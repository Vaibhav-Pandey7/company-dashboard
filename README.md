# Company history dashboard

Turns a JSON file of company filings into a year-by-year dashboard.
The page starts empty and shows a dashboard after you upload a file.

## Run
    npm install
    npm run dev       # local server
    npx vitest run    # tests
    npm run build     # production files in dist/

## How it works
Validate (Zod) → normalize → check → build model → summary and questions.
Data is processed in the browser. An uploaded file is saved in localStorage.

## Input
`{ "company": "...", "filings": [{ "id", "form", "filed", "financial_year", ... }] }`

Forms: Incorporation, Accounts, Annual return, Share allotment,
Loan registered, Loan repaid, Director joined, Director left.

## Flagging rules
- Problems are shown, not silently corrected. Reported values stay as filed.
- Date and number formats are converted and noted.
- For a repeated year, the latest filing is shown.

## Known limits
- Ambiguous dates such as 03/04/2019 are read as day/month.
- Identical content is counted once, even if the dates differ.
- Partial loan repayments are not matched.
- The unit check compares nearby years and can misread real 10x growth.
- Names must match apart from case and spacing.
- The missing-year cutoff (31 January) is a simple rule, not a legal deadline.

### Note on AI Chat Exports

The conversations in `ai-chats/` were exported using a Claude chat export extension. The export process may not have captured all code snippets, images, attachments, or other content from the original conversations. Therefore, some parts of the conversations may be missing or incomplete.

The final source code and implementation are available in the main project repository.