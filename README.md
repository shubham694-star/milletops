# MilletOps

Batch, stock and expiry tracking for small millet brands. It runs in the browser with no server, account or dependencies.

**Status:** new project, first version (0.1). It has no known users yet.

## What it does

- Records batches with a code, product, quantity, made date and expiry date
- Picks stock for each sale from the batch that expires first
- Never sells from expired batches, and refuses to oversell
- Flags batches that have expired or expire within 30 days
- Exports stock to CSV

## Use it

Download the files and open `index.html` in a browser.

Data is saved only in that browser. Clearing browser data deletes it, so download the CSV regularly. CSV import is not available yet.

## Run the tests

Needs Node.js 18 or later:

    node --test

## Licence

MIT. See [LICENSE](LICENSE).
