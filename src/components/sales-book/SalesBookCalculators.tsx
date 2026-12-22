'use client'

import React, { useState } from 'react'
import { Calculator, Check, Copy, Landmark, Percent, TrendingUp } from 'lucide-react'

function fmtSar(val: number): string {
  if (!Number.isFinite(val)) return 'SAR 0'
  return `SAR ${Math.round(val).toLocaleString('en-US')}`
}

export default function SalesBookCalculators() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const copySummary = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  // 1. RETT & Closing Cost Calculator
  const [rettPrice, setRettPrice] = useState<number>(1500000)
  const [dealType, setDealType] = useState<'primary' | 'resale'>('primary')
  const [saudiFirstHome, setSaudiFirstHome] = useState<boolean>(true)

  const taxableForRett = saudiFirstHome
    ? Math.max(0, rettPrice - 1_000_000)
    : Math.max(0, rettPrice)
  const rettAmount = taxableForRett * 0.05
  const brokerageFee = dealType === 'resale' ? Math.max(0, rettPrice) * 0.025 : 0
  const brokerageVat = brokerageFee * 0.15
  const totalClosingFees = rettAmount + brokerageFee + brokerageVat
  const totalCashNeeded = Math.max(0, rettPrice) + totalClosingFees

  // 2. Net Rental Yield Calculator
  const [yieldPrice, setYieldPrice] = useState<number>(1200000)
  const [annualRent, setAnnualRent] = useState<number>(90000)
  const [mullakFee, setMullakFee] = useState<number>(6000)
  const [includeRettInCost, setIncludeRettInCost] = useState<boolean>(true)

  const effectiveCost =
    Math.max(1, yieldPrice) * (includeRettInCost ? 1.05 : 1)
  const grossYield = (Math.max(0, annualRent) / Math.max(1, yieldPrice)) * 100
  const netAnnualIncome = Math.max(0, annualRent) - Math.max(0, mullakFee)
  const netYield = (netAnnualIncome / effectiveCost) * 100
  const paybackYears = netAnnualIncome > 0 ? effectiveCost / netAnnualIncome : 0

  // 3. Down Payment & Mortgage Estimator
  const [mortPrice, setMortPrice] = useState<number>(1500000)
  const [downPct, setDownPct] = useState<number>(10)
  const [annualRate, setAnnualRate] = useState<number>(4.5)
  const [tenureYears, setTenureYears] = useState<number>(20)

  const downPayment = Math.max(0, mortPrice) * (downPct / 100)
  const loanAmount = Math.max(0, mortPrice - downPayment)
  const monthlyRate = annualRate / 100 / 12
  const totalMonths = Math.max(1, tenureYears * 12)
  const monthlyInstallment =
    monthlyRate > 0
      ? (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1)
      : loanAmount / totalMonths
  const minSalary55Dbr = monthlyInstallment / 0.55

  return (
    <div className="sb-grid-2">
      {/* Calculator 1: RETT & Closing Cost */}
      <div className="sb-card">
        <div className="sb-card-body">
          <div className="sb-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sb-title-icon" style={{ width: 36, height: 36 }}>
                <Percent size={17} />
              </div>
              <div>
                <h3 className="sb-card-title">RETT (5%) & Closing Cost</h3>
                <p className="sb-card-sub">
                  Instant buyer cash breakdown for primary & resale deals.
                </p>
              </div>
            </div>
          </div>

          <div className="sb-calc-grid-2">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Property Price (SAR)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={rettPrice}
                onChange={(e) => setRettPrice(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Deal Type
              </label>
              <select
                value={dealType}
                onChange={(e) => setDealType(e.target.value as 'primary' | 'resale')}
                className="sb-select"
              >
                <option value="primary">Primary (Developer)</option>
                <option value="resale">Resale (2.5% + VAT)</option>
              </select>
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: 'var(--text-primary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={saudiFirstHome}
              onChange={(e) => setSaudiFirstHome(e.target.checked)}
            />
            Saudi Citizen First-Home Exemption (0% RETT on first SAR 1,000,000)
          </label>

          <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <span className="sb-spec-label">RETT (5%)</span>
              <span className="sb-spec-val">{fmtSar(rettAmount)}</span>
            </div>
            <div>
              <span className="sb-spec-label">Brokerage + 15% VAT</span>
              <span className="sb-spec-val">
                {dealType === 'resale'
                  ? fmtSar(brokerageFee + brokerageVat)
                  : 'SAR 0 (Developer)'}
              </span>
            </div>
            <div>
              <span className="sb-spec-label">Total Closing Fees</span>
              <span className="sb-spec-val" style={{ color: 'var(--accent)' }}>
                {fmtSar(totalClosingFees)}
              </span>
            </div>
            <div>
              <span className="sb-spec-label">Total Price + Fees</span>
              <span className="sb-spec-val">{fmtSar(totalCashNeeded)}</span>
            </div>
          </div>

          <div className="sb-card-actions">
            <button
              type="button"
              onClick={() =>
                copySummary(
                  'rett',
                  `Closing Cost Estimate (${dealType === 'primary' ? 'Primary Developer' : 'Resale'}):\n• Property Price: ${fmtSar(rettPrice)}\n• RETT (5%${saudiFirstHome ? ' w/ 1M First-Home Exemption' : ''}): ${fmtSar(rettAmount)}${dealType === 'resale' ? `\n• Brokerage (2.5% + VAT): ${fmtSar(brokerageFee + brokerageVat)}` : ''}\n• Total Closing Fees: ${fmtSar(totalClosingFees)}\n• Total All-In: ${fmtSar(totalCashNeeded)}`
                )
              }
              className="btn btn-primary btn-sm"
            >
              {copiedKey === 'rett' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'rett' ? 'Copied!' : 'Copy Breakdown'}
            </button>
          </div>
        </div>
      </div>

      {/* Calculator 2: Net Rental Yield */}
      <div className="sb-card">
        <div className="sb-card-body">
          <div className="sb-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sb-title-icon" style={{ width: 36, height: 36 }}>
                <TrendingUp size={17} />
              </div>
              <div>
                <h3 className="sb-card-title">Net Rental Yield (ROI)</h3>
                <p className="sb-card-sub">
                  Calculate realistic investor yield after Mullak & RETT.
                </p>
              </div>
            </div>
          </div>

          <div className="sb-calc-grid-3">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Price (SAR)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={yieldPrice}
                onChange={(e) => setYieldPrice(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Annual Rent
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={annualRent}
                onChange={(e) => setAnnualRent(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Mullak / Yr
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={mullakFee}
                onChange={(e) => setMullakFee(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: 'var(--text-primary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={includeRettInCost}
              onChange={(e) => setIncludeRettInCost(e.target.checked)}
            />
            Include 5% RETT in purchase cost basis
          </label>

          <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <span className="sb-spec-label">Gross Yield</span>
              <span className="sb-spec-val">{grossYield.toFixed(2)}%</span>
            </div>
            <div>
              <span className="sb-spec-label">Net Yield (After Fees)</span>
              <span className="sb-spec-val" style={{ color: '#16A34A' }}>
                {netYield.toFixed(2)}%
              </span>
            </div>
            <div>
              <span className="sb-spec-label">Net Annual Income</span>
              <span className="sb-spec-val">{fmtSar(netAnnualIncome)}</span>
            </div>
            <div>
              <span className="sb-spec-label">Est. Payback</span>
              <span className="sb-spec-val">
                {paybackYears > 0 ? `${paybackYears.toFixed(1)} yrs` : '—'}
              </span>
            </div>
          </div>

          <div className="sb-card-actions">
            <button
              type="button"
              onClick={() =>
                copySummary(
                  'yield',
                  `Rental Yield Estimate:\n• Property Price: ${fmtSar(yieldPrice)}\n• Expected Annual Rent: ${fmtSar(annualRent)}\n• Annual Mullak Service Fee: ${fmtSar(mullakFee)}\n• Gross Yield: ${grossYield.toFixed(2)}%\n• Net Annual Income: ${fmtSar(netAnnualIncome)}\n• Net Yield: ${netYield.toFixed(2)}%`
                )
              }
              className="btn btn-primary btn-sm"
            >
              {copiedKey === 'yield' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'yield' ? 'Copied!' : 'Copy ROI Summary'}
            </button>
          </div>
        </div>
      </div>

      {/* Calculator 3: Down Payment & Mortgage Estimator */}
      <div className="sb-card">
        <div className="sb-card-body">
          <div className="sb-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sb-title-icon" style={{ width: 36, height: 36 }}>
                <Landmark size={17} />
              </div>
              <div>
                <h3 className="sb-card-title">Down Payment & Mortgage Estimator</h3>
                <p className="sb-card-sub">
                  Quick monthly payment & 55% DBR salary check on calls.
                </p>
              </div>
            </div>
          </div>

          <div className="sb-pills">
            {[
              { label: 'Saudi 1st Home (10%)', pct: 10 },
              { label: 'Expat / Iqama (20%)', pct: 20 },
              { label: '2nd Home / Inv (30%)', pct: 30 },
            ].map((preset) => (
              <button
                key={preset.pct}
                type="button"
                onClick={() => setDownPct(preset.pct)}
                className={`sb-pill ${downPct === preset.pct ? 'active' : ''}`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="sb-calc-grid-4">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Price (SAR)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={mortPrice}
                onChange={(e) => setMortPrice(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Down %
              </label>
              <input
                type="number"
                min={5}
                max={90}
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Rate %
              </label>
              <input
                type="number"
                min={0}
                max={20}
                step={0.1}
                value={annualRate}
                onChange={(e) => setAnnualRate(Number(e.target.value) || 0)}
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Years
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value) || 1)}
                className="sb-input"
              />
            </div>
          </div>

          <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <span className="sb-spec-label">Down Payment ({downPct}%)</span>
              <span className="sb-spec-val">{fmtSar(downPayment)}</span>
            </div>
            <div>
              <span className="sb-spec-label">Bank Finance Amount</span>
              <span className="sb-spec-val">{fmtSar(loanAmount)}</span>
            </div>
            <div>
              <span className="sb-spec-label">Est. Monthly Payment</span>
              <span className="sb-spec-val" style={{ color: 'var(--accent)' }}>
                {fmtSar(monthlyInstallment)} / mo
              </span>
            </div>
            <div>
              <span className="sb-spec-label">Min. Net Salary (55% DBR)</span>
              <span className="sb-spec-val">{fmtSar(minSalary55Dbr)} / mo</span>
            </div>
          </div>

          <div className="sb-card-actions">
            <button
              type="button"
              onClick={() =>
                copySummary(
                  'mortgage',
                  `Indicative Mortgage Estimate:\n• Property Price: ${fmtSar(mortPrice)}\n• Down Payment (${downPct}%): ${fmtSar(downPayment)}\n• Loan Amount: ${fmtSar(loanAmount)}\n• Tenure: ${tenureYears} years @ ${annualRate}% p.a.\n• Est. Monthly Installment: ${fmtSar(monthlyInstallment)}/month\n(Indicative only — subject to bank credit & Taqeem valuation.)`
                )
              }
              className="btn btn-primary btn-sm"
            >
              {copiedKey === 'mortgage' ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === 'mortgage' ? 'Copied!' : 'Copy Estimate'}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Reference Card */}
      <div className="sb-card">
        <div className="sb-card-body">
          <div className="sb-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="sb-title-icon" style={{ width: 36, height: 36 }}>
                <Calculator size={17} />
              </div>
              <div>
                <h3 className="sb-card-title">KSA Quick Numbers Cheat Sheet</h3>
                <p className="sb-card-sub">
                  Standard rates to quote accurately on client calls.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <span className="sb-spec-label">RETT (Real Estate Transaction Tax)</span>
                <span className="sb-spec-val">
                  5% (Saudi 1st-Home exempt on first SAR 1,000,000)
                </span>
              </div>
            </div>
            <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <span className="sb-spec-label">Standard Brokerage Fee (REGA)</span>
                <span className="sb-spec-val">
                  Up to 2.5% + 15% VAT on commission (Primary paid by developer)
                </span>
              </div>
            </div>
            <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <span className="sb-spec-label">Typical Bank Down Payment (LTV)</span>
                <span className="sb-spec-val">
                  10% Saudi 1st Home • 20%–30% Expat / 2nd Home
                </span>
              </div>
            </div>
            <div className="sb-specs-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <span className="sb-spec-label">SAMA Debt Burden Ratio (DBR) Cap</span>
                <span className="sb-spec-val">
                  ~55%–65% of net monthly salary (incl. existing loans)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
