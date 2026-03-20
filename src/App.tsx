import { useEffect, useMemo, useState } from "react";

type Flip = {
  id: number;
  itemName: string;
  itemCost: number;
  salePrice: number;
  shippingCharged: number;
  shippingPaid: number;
  ebayFeePercent: number;
  processingFeePercent: number;
  extraCosts: number;
  revenue: number;
  totalFees: number;
  totalCosts: number;
  netProfit: number;
  roi: number;
  margin: number;
  createdAt: string;
};

const STORAGE_KEY = "flipper-profit-history";
const THEME_KEY = "flipper-theme";
const FORM_KEY = "flipper-form-draft";

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

function formatPercent(value: number) {
  return `${value.toFixed(2)}%`;
}

function escapeCsvValue(value: string | number) {
  const stringValue = String(value);
  if (
    stringValue.includes(",") ||
    stringValue.includes('"') ||
    stringValue.includes("\n")
  ) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

export default function App() {
  const [itemName, setItemName] = useState("");
  const [itemCost, setItemCost] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [shippingCharged, setShippingCharged] = useState(0);
  const [shippingPaid, setShippingPaid] = useState(0);
  const [ebayFeePercent, setEbayFeePercent] = useState(13.25);
  const [processingFeePercent, setProcessingFeePercent] = useState(2.9);
  const [extraCosts, setExtraCosts] = useState(0);
  const [savedFlips, setSavedFlips] = useState<Flip[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [searchTerm, setSearchTerm] = useState("");
  const [profitFilter, setProfitFilter] = useState<
    "all" | "profitable" | "losses"
  >("all");

  useEffect(() => {
    const storedFlips = localStorage.getItem(STORAGE_KEY);
    if (storedFlips) {
      try {
        const parsed = JSON.parse(storedFlips) as Flip[];
        setSavedFlips(parsed);
      } catch (error) {
        console.error("Failed to parse saved flips:", error);
      }
    }

    const storedTheme = localStorage.getItem(THEME_KEY);
    if (storedTheme === "dark" || storedTheme === "light") {
      setTheme(storedTheme);
    }

    const storedFormDraft = localStorage.getItem(FORM_KEY);
    if (storedFormDraft) {
      try {
        const draft = JSON.parse(storedFormDraft);

        setItemName(draft.itemName ?? "");
        setItemCost(draft.itemCost ?? 0);
        setSalePrice(draft.salePrice ?? 0);
        setShippingCharged(draft.shippingCharged ?? 0);
        setShippingPaid(draft.shippingPaid ?? 0);
        setEbayFeePercent(draft.ebayFeePercent ?? 13.25);
        setProcessingFeePercent(draft.processingFeePercent ?? 2.9);
        setExtraCosts(draft.extraCosts ?? 0);
      } catch (error) {
        console.error("Failed to parse saved form draft:", error);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedFlips));
  }, [savedFlips]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const formDraft = {
      itemName,
      itemCost,
      salePrice,
      shippingCharged,
      shippingPaid,
      ebayFeePercent,
      processingFeePercent,
      extraCosts,
    };

    localStorage.setItem(FORM_KEY, JSON.stringify(formDraft));
  }, [
    itemName,
    itemCost,
    salePrice,
    shippingCharged,
    shippingPaid,
    ebayFeePercent,
    processingFeePercent,
    extraCosts,
  ]);

  const results = useMemo(() => {
    const revenue = salePrice + shippingCharged;
    const ebayFee = revenue * (ebayFeePercent / 100);
    const processingFee = revenue * (processingFeePercent / 100);
    const totalFees = ebayFee + processingFee;
    const totalCosts = itemCost + shippingPaid + extraCosts + totalFees;
    const netProfit = revenue - totalCosts;
    const roi = itemCost > 0 ? (netProfit / itemCost) * 100 : 0;
    const margin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    const breakEvenBase =
      itemCost + shippingPaid + extraCosts - shippingCharged;
    const combinedFeeRate = (ebayFeePercent + processingFeePercent) / 100;
    const breakEvenSalePrice =
      combinedFeeRate < 1 ? breakEvenBase / (1 - combinedFeeRate) : 0;

    return {
      revenue,
      totalFees,
      totalCosts,
      netProfit,
      roi,
      margin,
      breakEvenSalePrice: breakEvenSalePrice > 0 ? breakEvenSalePrice : 0,
    };
  }, [
    itemCost,
    salePrice,
    shippingCharged,
    shippingPaid,
    ebayFeePercent,
    processingFeePercent,
    extraCosts,
  ]);

  const summary = useMemo(() => {
    const totalFlips = savedFlips.length;
    const totalProfit = savedFlips.reduce((sum, flip) => sum + flip.netProfit, 0);
    const averageProfit = totalFlips > 0 ? totalProfit / totalFlips : 0;
    const averageRoi =
      totalFlips > 0
        ? savedFlips.reduce((sum, flip) => sum + flip.roi, 0) / totalFlips
        : 0;

    const bestFlip =
      savedFlips.length > 0
        ? savedFlips.reduce((best, current) =>
            current.netProfit > best.netProfit ? current : best
          )
        : null;

    return {
      totalFlips,
      totalProfit,
      averageProfit,
      averageRoi,
      bestFlip,
    };
  }, [savedFlips]);

  const filteredFlips = useMemo(() => {
    return savedFlips.filter((flip) => {
      const matchesSearch = flip.itemName
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesProfitFilter =
        profitFilter === "all"
          ? true
          : profitFilter === "profitable"
          ? flip.netProfit >= 0
          : flip.netProfit < 0;

      return matchesSearch && matchesProfitFilter;
    });
  }, [savedFlips, searchTerm, profitFilter]);

  function resetForm() {
    setItemName("");
    setItemCost(0);
    setSalePrice(0);
    setShippingCharged(0);
    setShippingPaid(0);
    setEbayFeePercent(13.25);
    setProcessingFeePercent(2.9);
    setExtraCosts(0);
    setEditingId(null);

    localStorage.removeItem(FORM_KEY);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const flipData: Flip = {
      id: editingId ?? Date.now(),
      itemName: itemName.trim() || "Untitled Item",
      itemCost,
      salePrice,
      shippingCharged,
      shippingPaid,
      ebayFeePercent,
      processingFeePercent,
      extraCosts,
      revenue: results.revenue,
      totalFees: results.totalFees,
      totalCosts: results.totalCosts,
      netProfit: results.netProfit,
      roi: results.roi,
      margin: results.margin,
      createdAt:
        editingId !== null
          ? savedFlips.find((flip) => flip.id === editingId)?.createdAt ??
            new Date().toLocaleString()
          : new Date().toLocaleString(),
    };

    if (editingId !== null) {
      setSavedFlips((prev) =>
        prev.map((flip) => (flip.id === editingId ? flipData : flip))
      );
    } else {
      setSavedFlips((prev) => [flipData, ...prev]);
    }

    resetForm();
  }

  function handleEditFlip(flip: Flip) {
    setEditingId(flip.id);
    setItemName(flip.itemName);
    setItemCost(flip.itemCost);
    setSalePrice(flip.salePrice);
    setShippingCharged(flip.shippingCharged);
    setShippingPaid(flip.shippingPaid);
    setEbayFeePercent(flip.ebayFeePercent);
    setProcessingFeePercent(flip.processingFeePercent);
    setExtraCosts(flip.extraCosts);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function handleDeleteFlip(id: number) {
    const shouldDelete = window.confirm("Delete this saved flip?");
    if (!shouldDelete) return;

    setSavedFlips((prev) => prev.filter((flip) => flip.id !== id));

    if (editingId === id) {
      resetForm();
    }
  }

  function handleClearAll() {
    const confirmed = window.confirm("Delete all saved flips?");
    if (confirmed) {
      setSavedFlips([]);
      resetForm();
    }
  }

  function handleExportCsv() {
    if (savedFlips.length === 0) {
      window.alert("No saved flips to export yet.");
      return;
    }

    const headers = [
      "Item Name",
      "Item Cost",
      "Sale Price",
      "Shipping Charged",
      "Shipping Paid",
      "eBay Fee Percent",
      "Processing Fee Percent",
      "Extra Costs",
      "Revenue",
      "Total Fees",
      "Total Costs",
      "Net Profit",
      "ROI",
      "Margin",
      "Created At",
    ];

    const rows = savedFlips.map((flip) => [
      flip.itemName,
      flip.itemCost.toFixed(2),
      flip.salePrice.toFixed(2),
      flip.shippingCharged.toFixed(2),
      flip.shippingPaid.toFixed(2),
      flip.ebayFeePercent.toFixed(2),
      flip.processingFeePercent.toFixed(2),
      flip.extraCosts.toFixed(2),
      flip.revenue.toFixed(2),
      flip.totalFees.toFixed(2),
      flip.totalCosts.toFixed(2),
      flip.netProfit.toFixed(2),
      flip.roi.toFixed(2),
      flip.margin.toFixed(2),
      flip.createdAt,
    ]);

    const csvContent = [
      headers.map(escapeCsvValue).join(","),
      ...rows.map((row) => row.map(escapeCsvValue).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "flipper-profit-history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  function toggleTheme() {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }

  function handleNumberInputClick(
    event: React.MouseEvent<HTMLInputElement>
  ) {
    event.currentTarget.select();
  }

  function handleNumberInputFocus(
    event: React.FocusEvent<HTMLInputElement>
  ) {
    event.target.select();
  }

  return (
    <div className="app-shell">
      <div className="container">
        <header className="hero">
          <div>
            <p className="eyebrow">Resume Project</p>
            <h1>Flipper Profit Calculator</h1>
            <p className="subtitle">
              Calculate resale profit, fees, ROI, margin, save item history,
              export results to CSV, and track performance over time.
            </p>
          </div>

          <button onClick={toggleTheme} className="theme-toggle" type="button">
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </button>
        </header>

        <section className="summary-grid">
          <div className="summary-card">
            <span>Total Flips</span>
            <strong>{summary.totalFlips}</strong>
          </div>

          <div className="summary-card">
            <span>Total Profit</span>
            <strong
              className={
                summary.totalProfit >= 0 ? "positive-text" : "negative-text"
              }
            >
              {formatCurrency(summary.totalProfit)}
            </strong>
          </div>

          <div className="summary-card">
            <span>Average Profit</span>
            <strong>{formatCurrency(summary.averageProfit)}</strong>
          </div>

          <div className="summary-card">
            <span>Average ROI</span>
            <strong>{formatPercent(summary.averageRoi)}</strong>
          </div>

          <div className="summary-card summary-card-wide">
            <span>Best Flip</span>
            <strong>
              {summary.bestFlip
                ? `${summary.bestFlip.itemName} • ${formatCurrency(
                    summary.bestFlip.netProfit
                  )}`
                : "No saved flips yet"}
            </strong>
          </div>
        </section>

        <div className="grid-layout">
          <section className="card">
            <h2>{editingId !== null ? "Edit Flip" : "Calculator"}</h2>

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="input-group full-width">
                <label htmlFor="itemName">Item Name</label>
                <input
                  id="itemName"
                  type="text"
                  placeholder="Nike hoodie, Xbox controller, vintage lamp..."
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label htmlFor="itemCost">Item Cost</label>
                <input
                  id="itemCost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={itemCost}
                  onChange={(e) => setItemCost(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group">
                <label htmlFor="salePrice">Sale Price</label>
                <input
                  id="salePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group">
                <label htmlFor="shippingCharged">Shipping Charged to Buyer</label>
                <input
                  id="shippingCharged"
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingCharged}
                  onChange={(e) => setShippingCharged(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group">
                <label htmlFor="shippingPaid">Shipping You Pay</label>
                <input
                  id="shippingPaid"
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingPaid}
                  onChange={(e) => setShippingPaid(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group">
                <label htmlFor="ebayFeePercent">eBay Fee %</label>
                <input
                  id="ebayFeePercent"
                  type="number"
                  min="0"
                  step="0.01"
                  value={ebayFeePercent}
                  onChange={(e) => setEbayFeePercent(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group">
                <label htmlFor="processingFeePercent">Processing Fee %</label>
                <input
                  id="processingFeePercent"
                  type="number"
                  min="0"
                  step="0.01"
                  value={processingFeePercent}
                  onChange={(e) =>
                    setProcessingFeePercent(Number(e.target.value))
                  }
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="input-group full-width">
                <label htmlFor="extraCosts">Extra Costs</label>
                <input
                  id="extraCosts"
                  type="number"
                  min="0"
                  step="0.01"
                  value={extraCosts}
                  onChange={(e) => setExtraCosts(Number(e.target.value))}
                  onFocus={handleNumberInputFocus}
                  onClick={handleNumberInputClick}
                />
              </div>

              <div className="button-row full-width">
                <button type="submit" className="primary-button">
                  {editingId !== null ? "Update Flip" : "Save Flip"}
                </button>

                {editingId !== null && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="secondary-button"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card">
            <h2>Results</h2>

            <div className="results-grid">
              <div className="result-box">
                <span>Total Revenue</span>
                <strong>{formatCurrency(results.revenue)}</strong>
              </div>

              <div className="result-box">
                <span>Total Fees</span>
                <strong>{formatCurrency(results.totalFees)}</strong>
              </div>

              <div className="result-box">
                <span>Total Costs</span>
                <strong>{formatCurrency(results.totalCosts)}</strong>
              </div>

              <div className="result-box">
                <span>Net Profit</span>
                <strong
                  className={
                    results.netProfit >= 0 ? "positive-text" : "negative-text"
                  }
                >
                  {formatCurrency(results.netProfit)}
                </strong>
              </div>

              <div className="result-box">
                <span>ROI</span>
                <strong>{formatPercent(results.roi)}</strong>
              </div>

              <div className="result-box">
                <span>Profit Margin</span>
                <strong>{formatPercent(results.margin)}</strong>
              </div>

              <div className="result-box full-width-box">
                <span>Break-Even Sale Price</span>
                <strong>{formatCurrency(results.breakEvenSalePrice)}</strong>
              </div>
            </div>
          </section>
        </div>

        <section className="card history-card">
          <div className="history-header">
            <h2>Saved Flip History</h2>

            <div className="history-toolbar">
              {savedFlips.length > 0 && (
                <>
                  <button onClick={handleExportCsv} className="secondary-button">
                    Export CSV
                  </button>
                  <button onClick={handleClearAll} className="secondary-button">
                    Clear All
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="filters-row">
            <div className="filter-group search-group">
              <label htmlFor="searchFlips">Search Items</label>
              <input
                id="searchFlips"
                type="text"
                placeholder="Search by item name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="profitFilter">Filter</label>
              <select
                id="profitFilter"
                value={profitFilter}
                onChange={(e) =>
                  setProfitFilter(
                    e.target.value as "all" | "profitable" | "losses"
                  )
                }
                className="select-input"
              >
                <option value="all">All Flips</option>
                <option value="profitable">Profitable Only</option>
                <option value="losses">Losses Only</option>
              </select>
            </div>
          </div>

          {filteredFlips.length === 0 ? (
            <p className="empty-state">
              {savedFlips.length === 0
                ? "No saved flips yet. Add one above to start tracking your items."
                : "No flips match your current search or filter."}
            </p>
          ) : (
            <div className="history-list">
              {filteredFlips.map((flip) => (
                <div key={flip.id} className="history-item">
                  <div>
                    <h3>{flip.itemName}</h3>
                    <p className="history-date">Saved {flip.createdAt}</p>
                  </div>

                  <div className="history-stats">
                    <div>
                      <span>Profit</span>
                      <strong
                        className={
                          flip.netProfit >= 0 ? "positive-text" : "negative-text"
                        }
                      >
                        {formatCurrency(flip.netProfit)}
                      </strong>
                    </div>
                    <div>
                      <span>ROI</span>
                      <strong>{formatPercent(flip.roi)}</strong>
                    </div>
                    <div>
                      <span>Sale Price</span>
                      <strong>{formatCurrency(flip.salePrice)}</strong>
                    </div>
                  </div>

                  <div className="history-actions">
                    <button
                      onClick={() => handleEditFlip(flip)}
                      className="secondary-button"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteFlip(flip.id)}
                      className="delete-button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}