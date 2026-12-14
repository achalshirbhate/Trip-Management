export function aggregateBookingCosts(bookings = []) {
  return bookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0)
}

export function computeBudgetStatus(total, budget) {
  const isOverBudget = total >= budget
  const remaining = budget - total
  const percentage = budget > 0 ? Math.min((total / budget) * 100, 100) : 100
  return { remaining, isOverBudget, percentage }
}
