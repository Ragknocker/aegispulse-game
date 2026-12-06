"""Streamlit Analytics & LiveOps Dashboard for Aegis Pulse: Grid Defense."""

from __future__ import annotations

import json
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

import pandas as pd
import streamlit as st

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from analytics.server import DB_PATH, init_db, query_stats  # noqa: E402

st.set_page_config(page_title="Aegis Pulse Studio Analytics", layout="wide")
init_db(DB_PATH)

st.title("Aegis Pulse: Grid Defense — Studio Analytics Dashboard")
st.caption("Zero-budget local SQLite telemetry & real payout ledger. Real revenue is never fabricated.")

include_synthetic = st.sidebar.checkbox(
    "Include Synthetic QA Test Events (is_synthetic=1)",
    value=False,
    help="Only check this if you ran sample_seed.py to preview chart layouts.",
)

stats = query_stats(DB_PATH, include_synthetic=include_synthetic)

c1, c2, c3, c4, c5 = st.columns(5)
c1.metric("Unique Sessions", stats["unique_sessions"])
c2.metric("Runs Started", stats["runs_started"])
c3.metric("Runs Completed", stats["runs_completed"])
c4.metric("Avg Wave Reached", stats["avg_wave_reached"])
c5.metric("Verified Net Revenue", f"${stats['verified_net_revenue_usd']:.2f}")

col_left, col_right = st.columns(2)

with col_left:
    st.subheader("Tower Kill Distribution (Balance Check)")
    tk = stats["tower_kills"]
    if sum(tk.values()) > 0:
        df_tk = pd.DataFrame({"Tower": list(tk.keys()), "Kills": list(tk.values())}).set_index("Tower")
        st.bar_chart(df_tk)
    else:
        st.info("No completed runs recorded yet. Play a run at http://127.0.0.1:8765 to collect live data.")

with col_right:
    st.subheader("Roguelite Card Pick Frequency")
    cp = stats["card_picks"]
    if cp:
        df_cp = pd.DataFrame({"Card": list(cp.keys()), "Picks": list(cp.values())}).set_index("Card")
        st.bar_chart(df_cp)
    else:
        st.info("No Roguelite card picks logged yet.")

st.subheader("Verified Payout & Revenue Ledger (Real Transactions Only)")
with closing(sqlite3.connect(DB_PATH)) as conn:
    rev_df = pd.read_sql_query("SELECT * FROM revenue_ledger ORDER BY recorded_date DESC", conn)

if rev_df.empty:
    st.warning("No verified revenue transactions logged yet ($0.00). Log real payouts below once itch.io or portal payouts arrive.")
else:
    st.dataframe(rev_df, use_container_width=True)

with st.expander("Log Verified Real Payout (Google Pay / UPI / International Portals)"):
    with st.form("log_rev"):
        r_date = st.date_input("Date")
        r_plat = st.selectbox(
            "Platform / Rail",
            [
                "Google Pay / UPI (Direct)",
                "Razorpay / Cashfree (GPay)",
                "itch.io -> Payoneer (Indian Bank)",
                "CrazyGames -> Bank / PayPal",
                "Game Jolt -> Bank / PayPal",
                "Other",
            ],
        )
        r_type = st.selectbox("Source", ["Tip / UPI", "Supporter Pack", "Ad Rev-Share", "Sponsorship"])
        r_curr = st.radio("Entry Currency", ["INR (₹)", "USD ($)"], horizontal=True)
        r_gross = st.number_input("Gross Amount", min_value=0.0, step=10.0)
        r_fee = st.number_input("Gateway / Bank Fee", min_value=0.0, step=1.0)
        r_inr_per_usd = st.number_input("INR per USD (used when INR selected)", min_value=1.0, value=85.0, step=0.5)
        r_notes = st.text_input("UTR / Reference / Payout ID")
        if st.form_submit_button("Save Verified Entry"):
            net_orig = max(0.0, r_gross - r_fee)
            if r_curr == "INR (₹)":
                gross_usd = round(r_gross / r_inr_per_usd, 2)
                fee_usd = round(r_fee / r_inr_per_usd, 2)
                net = round(net_orig / r_inr_per_usd, 2)
                notes_full = f"₹{net_orig:.2f} INR | {r_notes}".strip(" |")
            else:
                gross_usd = round(r_gross, 2)
                fee_usd = round(r_fee, 2)
                net = round(net_orig, 2)
                notes_full = r_notes
            with closing(sqlite3.connect(DB_PATH)) as conn:
                with conn:
                    conn.execute(
                        """
                        INSERT INTO revenue_ledger (recorded_date, platform, source_type, gross_usd, platform_fee_usd, net_usd, notes)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (r_date.isoformat(), r_plat, r_type, gross_usd, fee_usd, net, notes_full),
                    )
            st.success(f"Recorded verified net ${net:.2f} USD ({notes_full}).")
            st.rerun()
