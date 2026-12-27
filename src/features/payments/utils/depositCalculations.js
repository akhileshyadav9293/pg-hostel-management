import { roundMoney } from './paymentCalculations';

const committedRefund = (refund) => ['Approved', 'Completed'].includes(refund.status);

export function calculateCollectedDeposit(depositId, collections = []) {
  return roundMoney(collections
    .filter((collection) => collection.depositId === depositId && collection.status === 'Collected')
    .reduce((total, collection) => total + Number(collection.amount || 0), 0));
}

export function calculateApprovedDeductions(depositId, deductions = []) {
  return roundMoney(deductions
    .filter((deduction) => deduction.depositId === depositId && deduction.status === 'Approved')
    .reduce((total, deduction) => total + Number(deduction.amount || 0), 0));
}

export function calculateCommittedRefunds(depositId, refunds = []) {
  return roundMoney(refunds
    .filter((refund) => refund.depositId === depositId && committedRefund(refund))
    .reduce((total, refund) => total + Number(refund.amount || 0), 0));
}

export function calculateRefundableAmount(state, depositId) {
  const collected = calculateCollectedDeposit(depositId, state.depositCollections);
  const deductions = calculateApprovedDeductions(depositId, state.depositDeductions);
  const refunds = calculateCommittedRefunds(depositId, state.refunds);
  return roundMoney(Math.max(0, collected - deductions - refunds));
}

export function calculateDepositBalance(state, depositId) {
  const deposit = state.deposits.find((item) => item.id === depositId);
  if (!deposit) return null;
  const collectedAmount = calculateCollectedDeposit(depositId, state.depositCollections);
  const approvedDeductions = calculateApprovedDeductions(depositId, state.depositDeductions);
  const committedRefunds = calculateCommittedRefunds(depositId, state.refunds);
  const refundableAmount = roundMoney(Math.max(0, collectedAmount - approvedDeductions - committedRefunds));
  return {
    depositId,
    expectedAmount: Number(deposit.expectedAmount || 0),
    outstandingCollectionAmount: roundMoney(Math.max(0, Number(deposit.expectedAmount || 0) - collectedAmount)),
    collectedAmount,
    approvedDeductions,
    committedRefunds,
    refundableAmount,
  };
}
