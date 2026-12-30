import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  RefreshCw,
  Ruler,
  Shirt,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_URL = "https://fitscan-api-901w.onrender.com/api/dashboard/stats";
const ACCENT = "#7C4DFF";
const PIE_COLORS = ["#7C4DFF", "#32D6C5", "#FFB74D", "#F06292", "#64B5F6"];

const numberFormat = new Intl.NumberFormat("en-IN");
const dateLabel = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
  });

function MetricCard({ icon: Icon, label, value, helper, trend }) {
  return (
    <article className="metric-card panel">
      <div className="metric-topline">
        <span className="metric-icon">
          <Icon size={19} />
        </span>
        {trend ? (
          <span className="trend">
            <ArrowUpRight size={14} /> Live
          </span>
        ) : null}
      </div>
      <p className="metric-label">{label}</p>
      <div className="metric-value">{value}</div>
      <p className="metric-helper">{helper}</p>
    </article>
  );
}

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <section className={`chart-card panel ${className}`}>
      <div className="chart-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <span className="chart-menu" aria-hidden="true">
          •••
        </span>
      </div>
      {children}
    </section>
  );
}

function ChartTooltip({ active, payload, label, valueLabel = "Scans" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span>{label}</span>
      <strong>
        {numberFormat.format(payload[0].value)} {valueLabel.toLowerCase()}
      </strong>
    </div>
  );
}

const BASE_API = "https://fitscan-api-901w.onrender.com";

const inputStyle = {
  background: "#121118",
  color: "#F5F4FA",
  border: "1px solid #353344",
  borderRadius: 8,
  padding: "8px 12px",
  fontSize: 14,
  outline: "none",
};

const btnPrimary = {
  background: ACCENT,
  color: "#FFFFFF",
  border: "none",
  borderRadius: 8,
  padding: "8px 14px",
  fontWeight: 600,
  cursor: "pointer",
};

const btnSecondary = {
  background: "#252332",
  color: "#E4E2EE",
  border: "1px solid #3E3B52",
  borderRadius: 8,
  padding: "6px 12px",
  fontSize: 13,
  cursor: "pointer",
};

const btnDanger = {
  background: "rgba(240, 98, 146, 0.16)",
  color: "#FF8AB3",
  border: "1px solid rgba(240, 98, 146, 0.45)",
  borderRadius: 8,
  padding: "6px 12px",
  fontSize: 13,
  cursor: "pointer",
};

function CrudPanel({ activeTab }) {
  const [products, setProducts] = useState([]);
  const [scans, setScans] = useState([]);
  const [form, setForm] = useState({
    id: null,
    name: "",
    category: "Shirt",
    gender: "Male",
    price: "",
    image_url: "",
    shoulder_L: "46.0",
  });
  const [editingScanId, setEditingScanId] = useState(null);
  const [editSize, setEditSize] = useState("L");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusType, setStatusType] = useState("info"); // "info" | "warn"

  const fetchAll = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      axios.get(`${BASE_API}/api/products`),
      axios.get(`${BASE_API}/api/scans`),
    ]);
    setProducts(pRes.data || []);
    setScans(sRes.data || []);
  }, []);

  useEffect(() => {
    if (activeTab !== "analytics") fetchAll();
  }, [activeTab, fetchAll]);

  const resetForm = () =>
    setForm({
      id: null,
      name: "",
      category: "Shirt",
      gender: "Male",
      price: "",
      image_url: "",
      shoulder_L: "46.0",
    });

  const saveProduct = async (e) => {
    e.preventDefault();
    const oldItem = products.find((p) => p.id === form.id);
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || "Shirt",
      gender: form.gender,
      price: Number(form.price),
      image_url: form.image_url || "https://via.placeholder.com/150",
      size_chart: {
        S: { shoulder_cm: Number(form.shoulder_L) - 5.5 },
        M: { shoulder_cm: Number(form.shoulder_L) - 3.0 },
        L: { shoulder_cm: Number(form.shoulder_L) },
        XL: { shoulder_cm: Number(form.shoulder_L) + 2.5 },
      },
    };

    if (form.id) {
      const res = await axios.put(
        `${BASE_API}/api/products/${form.id}`,
        payload,
      );
      const prevPrice = res.data?.updated_from_price ?? oldItem?.price;
      setStatusType("info");
      setStatusMsg(
        res.data?.message ||
          `Updated "${payload.name}" (ID #${form.id}): ₹${prevPrice} → ₹${payload.price}`,
      );
    } else {
      const res = await axios.post(`${BASE_API}/api/products`, payload);
      setStatusType("info");
      setStatusMsg(
        `Added "${payload.name}" (ID #${res.data?.id ?? ""}) at ₹${payload.price}`,
      );
    }
    resetForm();
    fetchAll();
  };

  const removeProduct = async (product) => {
    const ok = window.confirm(`Delete "${product.name}" (₹${product.price})?`);
    if (!ok) return;
    await axios.delete(`${BASE_API}/api/products/${product.id}`);
    setStatusType("warn");
    setStatusMsg(
      `Deleted "${product.name}" (ID #${product.id}, was ₹${product.price})`,
    );
    if (form.id === product.id) resetForm();
    fetchAll();
  };

  const saveScanEdit = async (scan) => {
    const oldSize = scan.recommended_size;
    await axios.put(`${BASE_API}/api/scans/${scan.id}`, {
      recommended_size: editSize,
    });
    setEditingScanId(null);
    setStatusType("info");
    setStatusMsg(
      `Updated scan for ${scan.customer_name} (#${scan.id}): ${oldSize} → ${editSize}`,
    );
    fetchAll();
  };

  const removeScan = async (scan) => {
    const ok = window.confirm(
      `Delete scan record for ${scan.customer_name} (#${scan.id})?`,
    );
    if (!ok) return;
    await axios.delete(`${BASE_API}/api/scans/${scan.id}`);
    setStatusType("warn");
    setStatusMsg(`Deleted scan record for ${scan.customer_name} (#${scan.id})`);
    fetchAll();
  };

  if (activeTab === "products") {
    return (
      <section className="panel" style={{ padding: 22, marginTop: 8 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0 }}>Products CRUD</h2>
          <span style={{ color: "#9C99AD", fontSize: 13 }}>
            {products.length} items
          </span>
        </div>

        {form.id && (
          <div
            style={{
              background: "rgba(124, 77, 255, 0.16)",
              border: "1px solid rgba(124, 77, 255, 0.5)",
              color: "#E8E2FF",
              padding: "10px 14px",
              borderRadius: 8,
              marginBottom: 12,
              fontSize: 14,
            }}
          >
            Editing: <strong>{form.name}</strong> (ID #{form.id}) — change price
            or fields and click <strong>Update</strong>.
          </div>
        )}

        {statusMsg && (
          <div
            style={{
              background:
                statusType === "warn"
                  ? "rgba(240, 98, 146, 0.14)"
                  : "rgba(50, 214, 197, 0.14)",
              border: `1px solid ${statusType === "warn" ? "rgba(240, 98, 146, 0.45)" : "rgba(50, 214, 197, 0.45)"}`,
              color: statusType === "warn" ? "#FF9EC0" : "#6FF2E5",
              padding: "10px 14px",
              borderRadius: 8,
              marginBottom: 14,
              fontSize: 14,
            }}
          >
            {statusMsg}
          </div>
        )}

        <form
          onSubmit={saveProduct}
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1.2fr 1fr 1fr 1fr auto auto",
            gap: 10,
            marginBottom: 18,
            alignItems: "center",
          }}
        >
          <input
            required
            style={inputStyle}
            placeholder="Product name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          />
          <select
            style={inputStyle}
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          >
            <option>Male</option>
            <option>Female</option>
            <option>Unisex</option>
          </select>
          <input
            required
            type="number"
            style={inputStyle}
            placeholder="Price (₹)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          <input
            type="number"
            step="0.1"
            style={inputStyle}
            placeholder="L Shoulder (cm)"
            value={form.shoulder_L}
            onChange={(e) => setForm({ ...form, shoulder_L: e.target.value })}
          />
          <button type="submit" style={btnPrimary}>
            {form.id ? "Update" : "Add Product"}
          </button>
          {form.id && (
            <button type="button" style={btnSecondary} onClick={resetForm}>
              Cancel
            </button>
          )}
        </form>

        <table
          width="100%"
          cellPadding="10"
          style={{ borderCollapse: "collapse" }}
        >
          <thead>
            <tr
              style={{
                borderBottom: "1px solid #2D2B3B",
                color: "#A9A6BA",
                fontSize: 13,
              }}
            >
              <th align="left">ID</th>
              <th align="left">Name</th>
              <th>Category</th>
              <th>Gender</th>
              <th>Price</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr
                key={p.id}
                style={{
                  borderBottom: "1px solid #22202E",
                  background:
                    form.id === p.id
                      ? "rgba(124, 77, 255, 0.12)"
                      : "transparent",
                }}
              >
                <td style={{ color: "#8F8CA3" }}>#{p.id}</td>
                <td style={{ fontWeight: 600, color: "#F5F4FA" }}>{p.name}</td>
                <td align="center">{p.category}</td>
                <td align="center">{p.gender}</td>
                <td align="center" style={{ fontWeight: 600 }}>
                  ₹{p.price}
                </td>
                <td align="center">
                  <div style={{ display: "inline-flex", gap: 8 }}>
                    <button
                      type="button"
                      style={btnSecondary}
                      onClick={() => {
                        setForm({
                          id: p.id,
                          name: p.name,
                          category: p.category,
                          gender: p.gender,
                          price: p.price,
                          image_url: p.image_url,
                          shoulder_L: p.size_chart?.L?.shoulder_cm ?? 46.0,
                        });
                        setStatusMsg("");
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      style={btnDanger}
                      onClick={() => removeProduct(p)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  return (
    <section className="panel" style={{ padding: 22, marginTop: 8 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <h2 style={{ margin: 0 }}>Scan Records CRUD</h2>
        <span style={{ color: "#9C99AD", fontSize: 13 }}>
          {scans.length} records
        </span>
      </div>

      {statusMsg && (
        <div
          style={{
            background:
              statusType === "warn"
                ? "rgba(240, 98, 146, 0.14)"
                : "rgba(50, 214, 197, 0.14)",
            border: `1px solid ${statusType === "warn" ? "rgba(240, 98, 146, 0.45)" : "rgba(50, 214, 197, 0.45)"}`,
            color: statusType === "warn" ? "#FF9EC0" : "#6FF2E5",
            padding: "10px 14px",
            borderRadius: 8,
            marginBottom: 14,
            fontSize: 14,
          }}
        >
          {statusMsg}
        </div>
      )}

      <table
        width="100%"
        cellPadding="10"
        style={{ borderCollapse: "collapse" }}
      >
        <thead>
          <tr
            style={{
              borderBottom: "1px solid #2D2B3B",
              color: "#A9A6BA",
              fontSize: 13,
            }}
          >
            <th align="left">ID</th>
            <th align="left">Customer</th>
            <th>Shoulder (cm)</th>
            <th>Size</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((s) => (
            <tr key={s.id} style={{ borderBottom: "1px solid #22202E" }}>
              <td style={{ color: "#8F8CA3" }}>#{s.id}</td>
              <td style={{ fontWeight: 600 }}>{s.customer_name}</td>
              <td align="center">{s.shoulder_cm}</td>
              <td align="center">
                {editingScanId === s.id ? (
                  <select
                    style={inputStyle}
                    value={editSize}
                    onChange={(e) => setEditSize(e.target.value)}
                  >
                    <option>S</option>
                    <option>M</option>
                    <option>L</option>
                    <option>XL</option>
                  </select>
                ) : (
                  s.recommended_size
                )}
              </td>
              <td align="center">
                <div style={{ display: "inline-flex", gap: 8 }}>
                  {editingScanId === s.id ? (
                    <button
                      type="button"
                      style={btnPrimary}
                      onClick={() => saveScanEdit(s)}
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      type="button"
                      style={btnSecondary}
                      onClick={() => {
                        setEditingScanId(s.id);
                        setEditSize(s.recommended_size);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    style={btnDanger}
                    onClick={() => removeScan(s)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

return (
  <section className="panel" style={{ padding: 20, marginTop: 16 }}>
    <h2>Scan Records CRUD</h2>
    {statusMsg && <p style={{ color: "#32D6C5" }}>{statusMsg}</p>}
    <table width="100%" cellPadding="8">
      <thead>
        <tr>
          <th align="left">Customer</th>
          <th>Shoulder (cm)</th>
          <th>Size</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {scans.map((s) => (
          <tr key={s.id}>
            <td>{s.customer_name}</td>
            <td align="center">{s.shoulder_cm}</td>
            <td align="center">
              {editingScanId === s.id ? (
                <select
                  value={editSize}
                  onChange={(e) => setEditSize(e.target.value)}
                >
                  <option>S</option>
                  <option>M</option>
                  <option>L</option>
                  <option>XL</option>
                </select>
              ) : (
                s.recommended_size
              )}
            </td>
            <td align="center">
              {editingScanId === s.id ? (
                <button onClick={() => saveScanEdit(s.id)}>Save</button>
              ) : (
                <button
                  onClick={() => {
                    setEditingScanId(s.id);
                    setEditSize(s.recommended_size);
                  }}
                >
                  Edit
                </button>
              )}{" "}
              <button onClick={() => removeScan(s.id)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);

export default function App() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState("analytics");

  const loadStats = useCallback(async (isRetry = false) => {
    setLoading(true);
    setError("");
    try {
      // Render free tier can sleep for ~15 minutes; the first request may take
      // up to a minute while the service cold-starts. Give it a generous window.
      const response = await axios.get(API_URL, { timeout: 60000 });
      setStats(response.data);
      setLastUpdated(new Date());
    } catch (requestError) {
      // One automatic retry: the first attempt often wakes the service up,
      // so the second attempt usually succeeds even when the first one fails.
      if (!isRetry) {
        await loadStats(true);
        return;
      }
      setError(
        requestError.response
          ? `The analytics API returned ${requestError.response.status}.`
          : "Could not reach the analytics API. The server may be waking up from sleep - try again in a moment.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const lineData = (stats?.scans_over_last_7_days ?? []).map((item) => ({
    ...item,
    day: dateLabel(item.date),
  }));
  const sizeData = stats?.size_distribution ?? [];
  const fitData = stats?.fit_preferences ?? [];
  const totalFitScans = fitData.reduce((sum, item) => sum + item.value, 0);

  return (
    <main className="dashboard-shell">
      <div className="dashboard-content">
        <header className="topbar">
          <div className="brand-lockup">
            <div className="brand-mark">
              <Ruler size={22} strokeWidth={2.4} />
            </div>
            <div>
              <p className="eyebrow">FITSCAN AI</p>
              <h1>Merchant Analytics</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="date-chip">
              <CalendarDays size={16} /> Last 7 days
            </div>
            <button
              className="refresh-button"
              onClick={loadStats}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              <span>Refresh</span>
            </button>
            <div className="avatar" title="Merchant">
              M
            </div>
          </div>
        </header>

        <section className="welcome-row">
          <div>
            <p className="eyebrow accent-text">OVERVIEW</p>
            <h2>Store performance</h2>
            <p className="welcome-copy">
              A clear view of customer scans and fit recommendations.
            </p>
          </div>
          {lastUpdated && (
            <span className="updated-label">
              Updated{" "}
              {lastUpdated.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          )}
        </section>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className="refresh-button"
            onClick={() => setActiveTab("analytics")}
            style={
              activeTab === "analytics"
                ? { background: ACCENT, color: "#fff" }
                : {}
            }
          >
            Analytics
          </button>
          <button
            type="button"
            className="refresh-button"
            onClick={() => setActiveTab("products")}
            style={
              activeTab === "products"
                ? { background: ACCENT, color: "#fff" }
                : {}
            }
          >
            Products CRUD
          </button>
          <button
            type="button"
            className="refresh-button"
            onClick={() => setActiveTab("scans")}
            style={
              activeTab === "scans" ? { background: ACCENT, color: "#fff" } : {}
            }
          >
            Scan Records CRUD
          </button>
        </div>

        {activeTab === "analytics" ? (
          <>
            {error && (
              <div className="error-banner" role="alert">
                <AlertCircle size={19} />
                <span>{error}</span>
                <button onClick={loadStats}>Try again</button>
              </div>
            )}

            <section className="metrics-grid" aria-label="Key metrics">
              <MetricCard
                icon={Users}
                label="Total Scans Today"
                value={
                  loading && !stats
                    ? "—"
                    : numberFormat.format(stats?.total_scans_today ?? 0)
                }
                helper="Completed customer scans"
                trend
              />
              <MetricCard
                icon={Shirt}
                label="Most Popular Size"
                value={
                  loading && !stats ? "—" : (stats?.most_popular_size ?? "—")
                }
                helper={
                  stats?.most_popular_size
                    ? "Leading recommendation overall"
                    : "No size data yet"
                }
              />
              <MetricCard
                icon={Activity}
                label="Total Scans"
                value={
                  loading && !stats
                    ? "—"
                    : numberFormat.format(stats?.total_scans ?? 0)
                }
                helper="All recorded customers"
              />
            </section>

            {loading && !stats ? (
              <section className="loading-grid" aria-label="Loading analytics">
                <div className="loading-panel panel" />
                <div className="loading-panel panel" />
                <div className="loading-panel panel" />
              </section>
            ) : (
              <section className="charts-grid">
                {/* Tamari existing 3 ChartCard blocks ahi j rehse */}
              </section>
            )}
          </>
        ) : (
          <CrudPanel activeTab={activeTab} />
        )}

        {loading && !stats ? (
          <section className="loading-grid" aria-label="Loading analytics">
            <div className="loading-panel panel" />
            <div className="loading-panel panel" />
            <div className="loading-panel panel" />
          </section>
        ) : (
          <section className="charts-grid">
            <ChartCard
              title="Customer Scans Over Time"
              subtitle="Daily completed scans · last 7 days"
              className="wide-chart"
            >
              <div className="chart-area line-area">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={lineData}
                    margin={{ top: 14, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#292832"
                      strokeDasharray="4 6"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#8D8B99", fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#777582", fontSize: 11 }}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="scans"
                      name="Scans"
                      stroke={ACCENT}
                      strokeWidth={3}
                      dot={{
                        r: 4,
                        fill: ACCENT,
                        stroke: "#17161d",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 6,
                        fill: ACCENT,
                        stroke: "#fff",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Recommended Size Distribution"
              subtitle="Most selected sizes"
            >
              <div className="chart-area">
                {sizeData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={sizeData}
                      margin={{ top: 10, right: 2, left: -22, bottom: 0 }}
                    >
                      <CartesianGrid
                        stroke="#292832"
                        strokeDasharray="4 6"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#A7A5B1", fontSize: 12 }}
                        dy={8}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#777582", fontSize: 11 }}
                      />
                      <Tooltip
                        content={<ChartTooltip valueLabel="Scans" />}
                        cursor={{ fill: "#ffffff0a" }}
                      />
                      <Bar
                        dataKey="value"
                        name="Scans"
                        fill={ACCENT}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="Size recommendations will appear here." />
                )}
              </div>
            </ChartCard>

            <ChartCard title="Fit Preferences" subtitle="Recommendation mix">
              <div className="chart-area pie-area">
                {fitData.length ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={fitData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={63}
                          outerRadius={91}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {fitData.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={PIE_COLORS[index % PIE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          content={<ChartTooltip valueLabel="Scans" />}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pie-center">
                      <strong>{numberFormat.format(totalFitScans)}</strong>
                      <span>scans</span>
                    </div>
                  </>
                ) : (
                  <EmptyChart message="Fit preferences will appear here." />
                )}
              </div>
              <div className="legend-list">
                {fitData.map((item, index) => (
                  <div className="legend-row" key={item.name}>
                    <span className="legend-name">
                      <i
                        style={{
                          background: PIE_COLORS[index % PIE_COLORS.length],
                        }}
                      />
                      {item.name}
                    </span>
                    <strong>
                      {totalFitScans
                        ? Math.round((item.value / totalFitScans) * 100)
                        : 0}
                      %
                    </strong>
                  </div>
                ))}
              </div>
            </ChartCard>
          </section>
        )}

        <footer className="dashboard-footer">
          <span>FitScan AI · Merchant workspace</span>
          <span>
            <ArrowDownRight size={13} /> Analytics are based on scans recorded
            by the mobile app.
          </span>
        </footer>
      </div>
    </main>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="empty-chart">
      <span>
        <Activity size={20} />
      </span>
      <p>{message}</p>
    </div>
  );
}
