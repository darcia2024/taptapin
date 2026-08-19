type TrendPoint = {
  day: string;
  nfc: number;
  qr: number;
};

type TrendChartProps = {
  data: TrendPoint[];
  /** Contoh: "30 hari terakhir". Default: "7 hari terakhir". */
  periodLabel?: string;
};

const DEFAULT_PERIOD_LABEL = "7 hari terakhir";
/** Batas label sumbu-x yang masih terbaca, berapa pun panjang periodenya. */
const MAX_AXIS_LABELS = 8;

function buildLinePath(values: number[], maxValue: number) {
  const width = 680;
  const height = 220;
  const step = width / (values.length - 1);

  return values
    .map((value, index) => {
      const x = index * step;
      const y = height - (value / maxValue) * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function TrendChart({ data, periodLabel = DEFAULT_PERIOD_LABEL }: TrendChartProps) {
  if (data.length === 0) {
    return (
      <section className="md3-card-high p-5">
        <div>
          <h2 className="text-xl font-semibold">Tren tap dan scan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Data akan muncul setelah kartu mulai menerima tap atau scan.
          </p>
        </div>
        <div className="mt-5 rounded-[24px] border border-dashed border-[var(--md-sys-color-outline-variant)] px-4 py-12 text-center">
          <p className="text-sm font-medium">Belum ada data tren</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Grafik {periodLabel} akan terbentuk otomatis dari aktivitas kartu.
          </p>
        </div>
      </section>
    );
  }

  const maxValue = Math.max(1, ...data.flatMap((point) => [point.nfc, point.qr]));
  const nfcPath = buildLinePath(
    data.map((point) => point.nfc),
    maxValue,
  );
  const qrPath = buildLinePath(
    data.map((point) => point.qr),
    maxValue,
  );
  const totalNfc = data.reduce((sum, point) => sum + point.nfc, 0);
  const totalQr = data.reduce((sum, point) => sum + point.qr, 0);

  // Dengan periode panjang (30/90 hari), menandai tiap titik bikin sumbu-x
  // numpuk tak terbaca — jadi cuma sebagian titik yang dapat label/marker,
  // meski garis trennya sendiri tetap digambar dari semua titik.
  const labelEvery = Math.max(1, Math.ceil(data.length / MAX_AXIS_LABELS));

  return (
    <section className="md3-card-high p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Tren tap dan scan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap NFC dan scan QR {periodLabel}, langsung dari database.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-[18px] bg-[var(--md-sys-color-surface-container-highest)] px-4 py-3">
            <p className="text-xs text-muted-foreground">Total NFC</p>
            <p className="mt-1 font-semibold">{totalNfc.toLocaleString("id-ID")}</p>
          </div>
          <div className="rounded-[18px] bg-[var(--md-sys-color-surface-container-highest)] px-4 py-3">
            <p className="text-xs text-muted-foreground">Total QR</p>
            <p className="mt-1 font-semibold">{totalQr.toLocaleString("id-ID")}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] p-3">
        <svg
          viewBox="-28 -16 736 276"
          className="h-72 w-full"
          role="img"
          aria-label={"Grafik tren tap NFC dan scan QR " + periodLabel}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = 220 - ratio * 220;
            return (
              <g key={ratio}>
                <line x1="0" y1={y} x2="680" y2={y} stroke="var(--md-sys-color-outline-variant)" strokeWidth="1" />
                <text x="-10" y={y + 4} textAnchor="end" className="fill-[var(--md-sys-color-on-surface-variant)] text-[11px]">
                  {Math.round(maxValue * ratio)}
                </text>
              </g>
            );
          })}

          <path
            d={nfcPath}
            fill="none"
            stroke="var(--md-sys-color-primary)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d={qrPath}
            fill="none"
            stroke="var(--md-sys-color-on-surface-variant)"
            strokeWidth="3"
            strokeDasharray="7 5"
            strokeLinecap="round"
          />

          {data.map((point, index) => {
            const x = index * (680 / (data.length - 1));
            const isLastPoint = index === data.length - 1;
            const showLabel = index % labelEvery === 0 || isLastPoint;

            if (!showLabel) {
              return null;
            }

            const nfcY = 220 - (point.nfc / maxValue) * 220;
            const qrY = 220 - (point.qr / maxValue) * 220;

            return (
              <g key={index}>
                <circle cx={x} cy={nfcY} r="5" fill="var(--md-sys-color-primary)" stroke="var(--md-sys-color-surface-container-low)" strokeWidth="2" />
                <circle cx={x} cy={qrY} r="5" fill="var(--md-sys-color-on-surface-variant)" stroke="var(--md-sys-color-surface-container-low)" strokeWidth="2" />
                <text x={x} y="248" textAnchor="middle" className="fill-[var(--md-sys-color-on-surface-variant)] text-[12px]">
                  {point.day}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="h-1 w-6 rounded-full bg-[var(--md-sys-color-primary)]" />
          <span>Tap NFC</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="h-1 w-6 rounded-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to right, var(--md-sys-color-on-surface-variant) 0 7px, transparent 7px 12px)",
            }}
          />
          <span>Scan QR</span>
        </div>
      </div>
    </section>
  );
}
