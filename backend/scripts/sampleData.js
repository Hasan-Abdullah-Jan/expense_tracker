// [months ago, day of month, title, amount, category, type]
const ROWS = [
  [5, 1, 'Monthly allowance', 45000, 'Other', 'Income'],
  [5, 4, 'Hostel rent', 16000, 'Bills', 'Expense'],
  [5, 9, 'Groceries', 6850, 'Food', 'Expense'],
  [5, 17, 'Bus to Lahore', 2900, 'Travel', 'Expense'],
  [4, 1, 'Monthly allowance', 45000, 'Other', 'Income'],
  [4, 4, 'Hostel rent', 16000, 'Bills', 'Expense'],
  [4, 11, 'Logo design project', 18000, 'Other', 'Income'],
  [4, 14, 'Groceries', 7420, 'Food', 'Expense'],
  [4, 22, 'Semester books', 9300, 'Other', 'Expense'],
  [3, 1, 'Monthly allowance', 45000, 'Other', 'Income'],
  [3, 4, 'Hostel rent', 16000, 'Bills', 'Expense'],
  [3, 8, 'Electricity bill', 4380, 'Bills', 'Expense'],
  [3, 19, 'Dinner with friends', 5200, 'Food', 'Expense'],
  [3, 25, 'Flight home', 24500, 'Travel', 'Expense'],
  [2, 1, 'Monthly allowance', 48000, 'Other', 'Income'],
  [2, 4, 'Hostel rent', 16000, 'Bills', 'Expense'],
  [2, 10, 'Groceries', 7150, 'Food', 'Expense'],
  [2, 15, 'Website for a client', 32000, 'Other', 'Income'],
  [2, 21, 'Phone repair', 6500, 'Other', 'Expense'],
  [1, 1, 'Monthly allowance', 48000, 'Other', 'Income'],
  [1, 4, 'Hostel rent', 16500, 'Bills', 'Expense'],
  [1, 7, 'Internet bill', 3250, 'Bills', 'Expense'],
  [1, 13, 'Groceries', 8240, 'Food', 'Expense'],
  [1, 20, 'Weekend in Murree', 14800, 'Travel', 'Expense'],
  [0, 1, 'Monthly allowance', 48000, 'Other', 'Income'],
  [0, 1, 'Hostel rent', 16500, 'Bills', 'Expense'],
  [0, 2, 'Groceries', 5980.5, 'Food', 'Expense'],
  [0, 2, 'Petrol', 3200, 'Travel', 'Expense'],
  [0, 3, 'Chai and samosas', 450, 'Food', 'Expense'],
];

export function sampleExpenses(today = new Date()) {
  return ROWS.map(([monthsAgo, day, title, amount, category, type]) => {
    const date = new Date(Date.UTC(today.getFullYear(), today.getMonth() - monthsAgo, day));
    return { title, amount, category, type, date: date.toISOString().slice(0, 10) };
  });
}
