import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'

// Initialize Firebase Admin
admin.initializeApp()

const db = admin.firestore()

// ===== TYPE DEFINITIONS =====

type TransactionType = 'sold' | 'sponsored' | 'free'

interface RecordTransactionPayload {
  uid: string
  bookId: string
  txnType: TransactionType
  quantity: number
  amount: number
}

interface RecordTransactionResponse {
  success: boolean
  message: string
  data?: {
    transactionId: string
    inventory: {
      bookId: string
      quantity: number
    } | null
    stats: {
      sold: number
      sponsored: number
      free: number
      totalScore: number
    }
  }
  error?: string
}

interface AdjustStockByAdminPayload {
  uid: string
  bookId: string
  change: number
  reason: string
}

interface AdjustStockByAdminResponse {
  success: boolean
  message: string
  data?: {
    inventory: {
      bookId: string
      quantity: number
    }
  }
  error?: string
}

// ===== CLOUD FUNCTION =====

/**
 * HTTP Callable function to record a transaction
 * Validates inputs, applies business rules, and updates Firestore atomically
 */
export const recordTransaction = functions.https.onCall(
  async (
    data: RecordTransactionPayload,
    context: functions.https.CallableContext
  ): Promise<RecordTransactionResponse> => {
    // Security: Verify user is authenticated
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated to record transactions'
      )
    }

    const { uid, bookId, txnType, quantity, amount } = data

    // Validate inputs
    if (!uid || !bookId || !txnType || quantity === undefined || amount === undefined) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Missing required fields: uid, bookId, txnType, quantity, amount'
      )
    }

    if (quantity <= 0) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Quantity must be greater than 0'
      )
    }

    if (!['sold', 'sponsored', 'free'].includes(txnType)) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        "Transaction type must be 'sold', 'sponsored', or 'free'"
      )
    }

    // Verify the authenticated user matches the uid in the payload
    if (context.auth.uid !== uid) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'User can only record transactions for themselves'
      )
    }

    try {
      // Use Firestore transaction for atomicity
      const result = await db.runTransaction(async (transaction) => {
        const inventoryId = `${uid}_${bookId}`
        const inventoryRef = db.collection('inventory').doc(inventoryId)
        const transactionsRef = db.collection('transactions').doc()

        let inventoryData: { bookId: string; quantity: number } | null = null

        // Apply business rules based on transaction type
        if (txnType === 'sold' || txnType === 'free') {
          // Deduct inventory for sold and free transactions
          const inventoryDoc = await transaction.get(inventoryRef)

          if (!inventoryDoc.exists) {
            throw new functions.https.HttpsError(
              'failed-precondition',
              `No inventory found for book ${bookId}`
            )
          }

          const currentQuantity = inventoryDoc.data()?.quantity || 0
          const newQuantity = currentQuantity - quantity

          if (newQuantity < 0) {
            throw new functions.https.HttpsError(
              'failed-precondition',
              `Insufficient inventory. Available: ${currentQuantity}, Requested: ${quantity}`
            )
          }

          // Update inventory
          transaction.update(inventoryRef, {
            quantity: newQuantity,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })

          // Create inventory movement record
          const movementRef = db.collection('inventoryMovements').doc()
          transaction.set(movementRef, {
            uid,
            bookId,
            change: -quantity,
            reason: txnType === 'sold' ? 'sale_deduction' : 'free_distribution',
            quantityAfter: newQuantity,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          })

          inventoryData = { bookId, quantity: newQuantity }
        }
        // For 'sponsored', no inventory change needed

        // Add transaction record
        transaction.set(transactionsRef, {
          uid,
          bookId,
          txnType,
          quantity,
          amount,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        return {
          transactionId: transactionsRef.id,
          inventoryData,
        }
      })

      // Fetch updated stats for the user
      const stats = await getUpdatedStats(uid)

      return {
        success: true,
        message: 'Transaction recorded successfully',
        data: {
          transactionId: result.transactionId,
          inventory: result.inventoryData,
          stats,
        },
      }
    } catch (error: any) {
      console.error('Error recording transaction:', error)

      // Re-throw HttpsError as-is
      if (error instanceof functions.https.HttpsError) {
        throw error
      }

      // Wrap other errors
      throw new functions.https.HttpsError(
        'internal',
        `Failed to record transaction: ${error.message}`
      )
    }
  }
)

/**
 * HTTP Callable function for admins to adjust user inventory
 * Validates admin role, applies stock changes, and creates movement records
 */
export const adjustStockByAdmin = functions.https.onCall(
  async (
    data: AdjustStockByAdminPayload,
    context: functions.https.CallableContext
  ): Promise<AdjustStockByAdminResponse> => {
    // Security: Verify user is authenticated
    if (!context.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'User must be authenticated to adjust stock'
      )
    }

    // Verify the user is an admin
    const adminProfile = await db.collection('profiles').doc(context.auth.uid).get()
    if (!adminProfile.exists || adminProfile.data()?.role !== 'admin') {
      throw new functions.https.HttpsError(
        'permission-denied',
        'Only admins can adjust stock'
      )
    }

    const { uid, bookId, change, reason } = data

    // Validate inputs
    if (!uid || !bookId || change === undefined || !reason) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Missing required fields: uid, bookId, change, reason'
      )
    }

    if (change === 0) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'Change must be non-zero'
      )
    }

    try {
      // Use Firestore transaction for atomicity
      const result = await db.runTransaction(async (transaction) => {
        const inventoryId = `${uid}_${bookId}`
        const inventoryRef = db.collection('inventory').doc(inventoryId)
        const inventoryDoc = await transaction.get(inventoryRef)

        let currentQuantity = 0
        let newQuantity = 0

        if (inventoryDoc.exists) {
          currentQuantity = inventoryDoc.data()?.quantity || 0
          newQuantity = currentQuantity + change

          // Prevent negative inventory
          if (newQuantity < 0) {
            throw new functions.https.HttpsError(
              'failed-precondition',
              `Insufficient inventory. Current: ${currentQuantity}, Requested change: ${change}`
            )
          }

          // Update existing inventory
          transaction.update(inventoryRef, {
            quantity: newQuantity,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })
        } else {
          // Create new inventory document
          if (change < 0) {
            throw new functions.https.HttpsError(
              'failed-precondition',
              'Cannot decrease inventory that does not exist'
            )
          }
          newQuantity = change

          transaction.set(inventoryRef, {
            uid,
            bookId,
            quantity: newQuantity,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })
        }

        // Create inventory movement record
        const movementRef = db.collection('inventoryMovements').doc()
        transaction.set(movementRef, {
          uid,
          bookId,
          change,
          reason: `Admin: ${reason}`,
          quantityAfter: newQuantity,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        return {
          bookId,
          quantity: newQuantity,
        }
      })

      return {
        success: true,
        message: 'Stock adjusted successfully',
        data: {
          inventory: result,
        },
      }
    } catch (error: any) {
      console.error('Error adjusting stock:', error)

      // Re-throw HttpsError as-is
      if (error instanceof functions.https.HttpsError) {
        throw error
      }

      // Wrap other errors
      throw new functions.https.HttpsError(
        'internal',
        `Failed to adjust stock: ${error.message}`
      )
    }
  }
)

// ===== HELPER FUNCTIONS =====

/**
 * Calculate updated stats for a user
 */
async function getUpdatedStats(uid: string): Promise<{
  sold: number
  sponsored: number
  free: number
  totalScore: number
}> {
  const transactionsSnapshot = await db
    .collection('transactions')
    .where('uid', '==', uid)
    .get()

  const stats = {
    sold: 0,
    sponsored: 0,
    free: 0,
    totalScore: 0,
  }

  transactionsSnapshot.forEach((doc) => {
    const txn = doc.data()
    if (txn.txnType === 'sold') {
      stats.sold += txn.quantity
      stats.totalScore += txn.amount
    } else if (txn.txnType === 'sponsored') {
      stats.sponsored += txn.quantity
      stats.totalScore += txn.amount
    } else if (txn.txnType === 'free') {
      stats.free += txn.quantity
      // Free transactions don't add to score
    }
  })

  return stats
}
