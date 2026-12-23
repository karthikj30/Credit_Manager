"""Learns, from 51,336 real Indian borrowers, how a score moves with facts a person can read off a credit report.

Data: "Leading Indian Bank & CIBIL Real-World Dataset" (kaggle.com/datasets/saurabhbadole/leading-indian-bank-and-cibil-real-world-dataset), files
Internal_Bank_Dataset.xlsx and External_Cibil_Dataset.xlsx. The rows are not in this repository; only the
averages below are written, to src/engine/real.json.

The model adds up one curve per fact, so each curve reads as "with everything else the same". Curves for facts
that should only ever help (or hurt) are held to that direction. This is a snapshot of different people, not the
same people over time: it shows what goes with a higher score, not what an action will do.

Run: python3 -I scripts/fit_real_data.py <folder with the two files>      needs pandas, openpyxl, scikit-learn
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import KFold

folder = Path(sys.argv[1])
people = pd.read_excel(folder / "Internal_Bank_Dataset.xlsx").merge(pd.read_excel(folder / "External_Cibil_Dataset.xlsx"), on="PROSPECTID")
people = people.replace(-99999, np.nan)
score = people.Credit_Score

# name in the app -> (column, direction the score should move as it grows, values to report)
FACTS = {
    "applications": ("enq_L3m", -1, [0, 1, 2, 3, 4, 5, 6, 8]),
    "age": ("Age_Oldest_TL", 1, [3, 6, 12, 24, 36, 60, 84, 120, 150, 180]),
    "onTime": ("num_std_12mts", 1, [0, 3, 6, 12, 18, 24, 30]),
    "sinceLate": ("time_since_recent_deliquency", 1, [1, 3, 6, 12, 18, 24, 30]),
    "sinceApplication": ("time_since_recent_enq", 1, [1, 30, 90, 180, 365, 730]),
    "cardUse": ("CC_utilization", -1, [0.05, 0.3, 0.5, 0.75, 1.0]),
}


def fit(rows, names):
    columns = [FACTS[n][0] for n in names]
    x, y = people.loc[rows, columns], score[rows]

    def model():
        return HistGradientBoostingRegressor(max_iter=250, learning_rate=0.08, min_samples_leaf=60, random_state=1,
                                             interaction_cst="no_interactions", monotonic_cst=[FACTS[n][1] for n in names])

    miss, guess = [], []
    for a, b in KFold(5, shuffle=True, random_state=1).split(x):
        miss.append(np.abs(model().fit(x.iloc[a], y.iloc[a]).predict(x.iloc[b]) - y.iloc[b]).mean())
        guess.append(np.abs(y.iloc[b] - y.iloc[a].mean()).mean())
    whole = model().fit(x, y)
    middle = x.median()
    curves, spread = {}, {}
    for n, c in zip(names, columns):
        points = FACTS[n][2]
        grid = pd.DataFrame([middle] * (len(points) + 1)).reset_index(drop=True)
        grid[c] = [*points, np.nan]
        out = whole.predict(grid)
        curves[n] = {"at": points, "points": [round(float(p - out[0]), 1) for p in out[:-1]], "none": round(float(out[-1] - out[0]), 1)}
        everyone = pd.DataFrame([middle] * len(x)).reset_index(drop=True)
        everyone[c] = x[c].to_numpy()
        spread[n] = round(float(whole.predict(everyone).std()), 1)
    return {"people": int(len(x)), "typicalMiss": round(float(np.mean(miss)), 1), "missGuessingAverage": round(float(np.mean(guess)), 1), "curves": curves, "spread": spread}


cards = people.CC_utilization.between(0, 1.5)
out = {
    "everyone": fit(score.notna(), ["applications", "age", "onTime", "sinceLate", "sinceApplication"]),
    "cardholders": fit(cards, list(FACTS)),
    "score": {"low": int(score.min()), "average": round(float(score.mean())), "high": int(score.max())},
}
Path(__file__).parent.parent.joinpath("src/engine/real.json").write_text(json.dumps(out, indent=1) + "\n")
print(json.dumps(out))
