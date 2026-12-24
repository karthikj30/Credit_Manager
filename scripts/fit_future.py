"""Learns what people with a given credit file really score, from 45,015 real Indian borrowers, for the
"See ahead" page. Writes only a table of typical scores to src/engine/future.json, never a person's row.

Method: gradient boosted trees that predict the 10th, 50th and 90th percentile score. More applications may never
raise the answer and an older file may never lower it, so small groups cannot create false patterns. The range is
then widened or narrowed on people the model has not seen, until it holds 8 in 10 of them (conformalised quantile
regression, Romano and others 2019). A last group of people is used only for the numbers we report.

Data and its limits: see fit_real_data.py. People with no lender enquiry or no account age on record are left out.

Run: python3 -I scripts/fit_future.py <folder with the two files>      needs pandas, openpyxl, scikit-learn
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.neighbors import NearestNeighbors

folder = Path(sys.argv[1])
people = pd.read_excel(folder / "Internal_Bank_Dataset.xlsx").merge(pd.read_excel(folder / "External_Cibil_Dataset.xlsx"), on="PROSPECTID")

# The bank sorted everyone into four groups, P1 to P4. The cut-offs turn out to be exact scores.
bank = people.groupby("Approved_Flag").Credit_Score
FROM = [int(bank.max()["P4"]) + 1, int(bank.min()["P2"]), int(bank.max()["P2"]) + 1]
where = np.digitize(people.Credit_Score, FROM)
groups = {"from": FROM, "people": np.bincount(where, minlength=4)[::-1].tolist(),
          "topInThird": round(float((people.Approved_Flag[where == 3] == "P3").mean()), 3),
          "asExpected": round(float((people.Approved_Flag.str[1].astype(int) == 4 - where).mean()), 4)}

# How long an application shows. People who applied 1, 2 or 3 times in one window only, against people who never
# applied that year, compared inside bands of the same credit age and averaged by the number of applicants.
known = people[(people.enq_L3m >= 0) & (people.enq_L12m >= 0)]
win = [known.enq_L3m, known.enq_L6m - known.enq_L3m, known.enq_L12m - known.enq_L6m]
band = pd.cut(known.Age_Oldest_TL, [0, 24, 60, 120, 1000], right=False)
fade = {"gap": [], "people": []}
for w, mine in enumerate(win):
    alone = sum(x for i, x in enumerate(win) if i != w) == 0
    middle = known[alone].groupby([band[alone], mine[alone]], observed=True).Credit_Score.agg(["median", "size"])
    gaps, sizes = [], []
    for k in (1, 2, 3):
        pairs = [(middle.loc[(b, 0), "median"] - middle.loc[(b, k), "median"], middle.loc[(b, k), "size"]) for b in band.cat.categories if (b, k) in middle.index]
        gaps.append(round(float(np.average([g for g, _ in pairs], weights=[n for _, n in pairs])), 1)); sizes.append(int(sum(n for _, n in pairs)))
    fade["gap"].append(gaps); fade["people"].append(sizes)
people = people.replace(-99999, np.nan)
people = people[people.enq_L3m.notna() & people.Age_Oldest_TL.notna()].reset_index(drop=True)
y = people.Credit_Score.to_numpy(float)

# Applications in the last 3, 4 to 6, and 7 to 12 months; months since the first account; ever late in 36 months.
E3, E6, E12 = 6, 4, 4
AGES = [0, 3, 6, 9, 12, 18, 24, 30, 36, 48, 60, 72, 84, 96, 108, 120, 150, 180]
a = people.enq_L3m.clip(upper=E3).to_numpy(int)
b = (people.enq_L6m - people.enq_L3m).clip(0, E6).to_numpy(int)
c = (people.enq_L12m - people.enq_L6m).clip(0, E12).to_numpy(int)
age = people.Age_Oldest_TL.clip(0, AGES[-1]).to_numpy(float)
late = people.time_since_recent_deliquency.notna().to_numpy(int)


def facts(a, b, c, age, late):
    """Running totals, so a month passing can only lower them."""
    return np.column_stack([a, a + b, a + b + c, age, late]).astype(float)


x = facts(a, b, c, age, late)
part = np.random.default_rng(7).choice(3, len(y), p=[0.6, 0.2, 0.2])
train, tune, test = part == 0, part == 1, part == 2
LEVELS = [0.1, 0.5, 0.9]
model = {q: HistGradientBoostingRegressor(loss="quantile", quantile=q, max_iter=300, learning_rate=0.06, min_samples_leaf=50,
                                          random_state=1, monotonic_cst=[-1, -1, -1, 1, 0]).fit(x[train], y[train]) for q in LEVELS}

# Every possible file, in the order the app reads it: late, a, b, c, age.
grid = np.array([(i, j, k, m, n) for n in (0, 1) for i in range(E3 + 1) for j in range(E6 + 1) for k in range(E12 + 1) for m in AGES])
table = np.sort(np.column_stack([model[q].predict(facts(*grid.T)) for q in LEVELS]), axis=1)

# Quantile trees can still bend the rules by a fraction of a point. Go over the table until no month of waiting costs anything.
shaped = table.reshape(2, E3 + 1, E6 + 1, E12 + 1, len(AGES), 3)
for _ in range(20):
    before = shaped.copy()
    np.maximum.accumulate(shaped, axis=4, out=shaped)
    for i in range(E3 + 1):
        for j in range(E6 + 1):
            for k in range(E12 + 1):
                same_or_better = [(i - 1, min(j + 1, E6), k), (i, j - 1, min(k + 1, E12)), (i, j, k - 1), (i - 1, j, k), (i, j - 1, k)]
                for q in same_or_better:
                    if min(q) >= 0:
                        shaped[:, i, j, k] = np.minimum(shaped[:, i, j, k], shaped[:, q[0], q[1], q[2]])
    if np.array_equal(before, shaped):
        break
table = shaped.reshape(-1, 3)


def lookup(rows):
    """The same reading the app does: exact on counts, straight line between ages."""
    at = np.searchsorted(AGES, age[rows], side="right") - 1
    hi = np.minimum(at + 1, len(AGES) - 1)
    low_age, high_age = np.array(AGES)[at], np.array(AGES)[hi]
    w = np.where(hi > at, (age[rows] - low_age) / np.maximum(high_age - low_age, 1), 0)[:, None]
    base = (((late[rows] * (E3 + 1) + a[rows]) * (E6 + 1) + b[rows]) * (E12 + 1) + c[rows]) * len(AGES)
    return table[base + at] * (1 - w) + table[base + hi] * w


t = lookup(tune)
miss = np.sort(np.maximum(t[:, 0] - y[tune], y[tune] - t[:, 2]))
extra = miss[int(np.ceil(0.8 * (len(miss) + 1))) - 1]
table[:, 0] -= extra
table[:, 2] += extra
seen = lookup(test)
inside = (y[test] >= seen[:, 0]) & (y[test] <= seen[:, 2])

# How many real people stand behind each kind of file. Ages are grouped; groups under 20 are reported as 0.
BANDS = [0, 12, 24, 36, 60, 84, 120]
band = np.searchsorted(BANDS, age, side="right") - 1
counts = np.zeros((2, E3 + 1, E6 + 1, len(BANDS)), int)
np.add.at(counts, (late, a, b, band), 1)
counts[counts < 20] = 0

# Textbook advice: "be like the closest person who scores 20 points more". Could you be, within a year?
scale = x.std(axis=0)
who = np.where(test)[0][:2000]
finder = NearestNeighbors(n_neighbors=400).fit(x / scale)
near = finder.kneighbors(x[who] / scale, return_distance=False)
found = impossible = 0
for person, others in zip(who, near):
    better = others[y[others] >= y[person] + 20]
    if len(better):
        found += 1
        grow = age[better[0]] - age[person]
        impossible += grow < 0 or grow > 12 or (late[person] == 1 and late[better[0]] == 0)

# Do the patterns survive when people of the same age, income and job tenure are compared?
extras = people[["AGE", "NETMONTHLYINCOME", "Time_With_Curr_Empr", "Total_TL"]].to_numpy(float)
full = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, min_samples_leaf=50, random_state=1).fit(np.column_stack([x, extras])[train], y[train])
plain = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, min_samples_leaf=50, random_state=1).fit(x[train], y[train])


def shift(m, more, change):
    z = x[test].copy()
    z = change(z)
    old = np.column_stack([x[test], extras[test]]) if more else x[test]
    new = np.column_stack([z, extras[test]]) if more else z
    return m.predict(new) - m.predict(old)


def older(z):
    z[:, 3] += 24
    return z


def quiet(z):
    z[:, 0] = 0
    return z


some = x[test][:, 0] >= 2
check = {
    "twoYearsOlder": [round(float(shift(plain, 0, older).mean()), 1), round(float(shift(full, 1, older).mean()), 1)],
    "noRecentApplications": [round(float(shift(plain, 0, quiet)[some].mean()), 1), round(float(shift(full, 1, quiet)[some].mean()), 1)],
}
since = people.time_since_recent_deliquency
out = {
    "people": len(y), "tested": int(test.sum()), "groups": groups, "fade": fade,
    "typicalMiss": round(float(np.abs(seen[:, 1] - y[test]).mean()), 1),
    "missGuessing": round(float(np.abs(np.median(y[train]) - y[test]).mean()), 1),
    "inside": round(float(inside.mean()), 3), "width": round(float((seen[:, 2] - seen[:, 0]).mean()), 1),
    "impossible": round(float(impossible / found), 2), "advised": found,
    "sameKindOfPerson": check,
    "lateMonthsAgo": {"upTo3": float(np.median(y[since <= 3])), "24to36": float(np.median(y[since >= 24]))},
    "ages": AGES, "bands": BANDS, "size": [E3 + 1, E6 + 1, E12 + 1],
    "counts": counts.ravel().tolist(),
    "low": table[:, 0].round().astype(int).tolist(), "mid": (table[:, 1] * 10).round().astype(int).tolist(), "high": table[:, 2].round().astype(int).tolist(),
}
Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).parent.parent / "src/engine/future.json").write_text(json.dumps(out) + "\n")
print({k: v for k, v in out.items() if k not in ("counts", "low", "mid", "high")}, "widened by", round(float(extra), 1))
