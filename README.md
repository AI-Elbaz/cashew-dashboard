# Financial Dashboard

A single-file, client-side dashboard for visualizing personal financial data. This application parses CSV exports (specifically optimized for Cashew) to generate interactive charts, trends, and actionable insights.

## About This Project

This is a **personal utility tool** designed for individual use. The entire application is intentionally built as a single file to make it easy to update and iterate using AI assistants like Claude. 

**Note:** This project was primarily generated and refined through AI assistance. It's optimized for personal convenience rather than production standards, so please don't judge my coding skills based on this.

## Features

*   **Interactive Visualization:** View income, expense, and savings trends over time using Recharts.
*   **Deep Analysis:** Calculate savings rates, financial runway, and expense volatility.
*   **Smart Filtering:** Filter by custom timeframes (Month, Quarter, Year, YTD) and toggle "Big Expenses" to normalize data.
*   **Category Breakdown:** Visualize spending habits by category and expense tiers.

## Tech Stack

*   **Framework:** React + TypeScript + Vite
*   **Styling:** Tailwind CSS + Shadcn UI
*   **Charts:** Recharts
*   **Data Parsing:** PapaParse
*   **Icons:** Lucide React

## Usage

1.  Export your transaction data as a CSV file (optimized for Cashew app exports).
2.  Click "Import Data" on the dashboard or drag and drop your file.
3.  The dashboard will automatically generate metrics and charts.
4.  Use the controls in the header to filter dates or exclude specific transaction outliers.

## Data Format

The application expects a CSV file with the following standard columns:
`date`, `amount`, `currency`, `category name`, `note`, `account`, and `income` (boolean).
