# api-bfcca0bb
Expose POST /feedback to accept a JSON body with name and message, validate both are non-empty strings, store the entry with a timestamp, and return it. Expose GET /feedback to return all stored entries as a JSON array sorted newest first.
