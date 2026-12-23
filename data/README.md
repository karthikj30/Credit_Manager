# Training data

Both files come from **[Leading Indian Bank & CIBIL Real-World Dataset](https://www.kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset)** by `saurabhbadole` on Kaggle. They are unchanged copies.

| File | Rows | What it holds |
|---|---|---|
| `Internal_Bank_Dataset.xlsx` | 51,336 people, 26 columns | Accounts opened and closed, types of loan, age of the oldest account |
| `External_Cibil_Dataset.xlsx` | 51,336 people, 62 columns | Late payments, applications for credit, income, and the credit score |

The two files join on `PROSPECTID`. The value `-99999` means "missing". A full list of columns is on the Kaggle page.

## How CreditManager uses it

| Script | Learns | Writes |
|---|---|---|
| `scripts/fit_future.py` | Typical score and 8-in-10 range for a credit file. 44,990 people, split 60% to train, 20% to set the range, 20% to test | `src/engine/future.json` |
| `scripts/fit_real_data.py` | How much each single fact goes with a higher or lower score. 51,336 people | `src/engine/real.json` |

```bash
pip install -r scripts/requirements.txt
```

```bash
python3 -I scripts/fit_future.py data
```

```bash
python3 -I scripts/fit_real_data.py data
```

The website never loads these files. It holds only the learned tables, and no group smaller than 20 people is counted in them.

## Only some columns are used

Applications for credit, age of the oldest account, late payments, on-time payments, card use and the score. **Gender, marital status and education are never used.** Age, income, job tenure and number of accounts are used once, to check that the patterns hold among similar people. They are not in the model.

## Know the limits

- **Origin not verified.** The uploader says only that it was "obtained from a Leading Indian Bank". The bank is not named, and we could not confirm it.
- **Licence.** Kaggle lists it under the [World Bank terms for datasets](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets), which allow reuse with credit. The World Bank did not make this data and has not endorsed this project.
- **Privacy.** There are no names, phone numbers or account numbers, but each row describes a person. Do not try to identify anyone.
- **One moment in time.** It does not follow the same people, so it shows what goes together, not what causes a score to change.
- **Scores run from 469 to 811.** People outside that range are not represented.

## Other data in this project

The demo reports, the error test (`scripts/reports.ts`) and the payment test (`scripts/random.ts`) use made-up people. They are not training data.
