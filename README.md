# Expense Tracker

A small web app to record and review daily spending, built with plain **HTML, CSS and JavaScript** (no frameworks).

## Features
- Add expenses with a title, amount in ₹, category and date, with input validation
- Delete expenses, and filter the list by category
- Total spent and a category-wise spending breakdown
- Data is saved in the browser (`localStorage`) and restored on reload
- Export all expenses to a CSV file
- Responsive layout that works on phones

## Notes on the code
- Money is stored as whole **paise** (integers), so sums never show floating-point errors such as 0.30000000000000004.
- User text is written to the page with `textContent`, never `innerHTML`, so typed HTML cannot run as code.
- CSV cells that start with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets do not run them as formulas.

## Run it
Open `index.html` in a browser. No install or build step.

## Ideas to extend it (pick one and make it yours)
- Edit an existing expense
- Filter by month
- Add a monthly budget with a warning when it is exceeded
- Show the breakdown as a chart
