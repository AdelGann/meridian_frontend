"use client";

import { useEffect, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import Chart from "@/components/chart";
import ChartLegend from "@/components/chart-legend";
import { getCandles, getSeries, refreshCandles } from "@/lib/api";
import { useLocalStorage } from "@/lib/use-local-storage";
import SymbolSearch from "@/components/symbol-search";
import { executeOrders, INITIAL_BALANCE, INTERVALS, ORDER_TYPES, holdingsOf } from "@/lib/logic/trading";
import { orderSchema, zodValidator } from "@/lib/validation";
import { toChart, submitOrder } from "./logic";
import type { Account, ChartCandle, OrderSide, OrderType } from "@/lib/types";

const inputClass =
  "rounded-lg bg-ink border border-line px-3 py-2 text-sm outline-none focus:border-accent transition-colors";

export default function TradePage() {
  const [account, setAccount] = useLocalStorage<Account>("meridian:paper", {
    balance: INITIAL_BALANCE,
    positions: [],
    orders: [],
  });
  const [symbol, setSymbol] = useState("ETHUSDT");
  const [interval, setInterval] = useState<(typeof INTERVALS)[number]>("1d");
  const [tpPct, setTpPct] = useState(10);
  const [periods, setPeriods] = useState(15);
  const [data, setData] = useState<ChartCandle[]>([]);
  const [ema50, setEma50] = useState<{ time: number; value: number }[]>([]);
  const [ema200, setEma200] = useState<{ time: number; value: number }[]>([]);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [tab, setTab] = useState<"posiciones" | "ordenes" | "historial">("posiciones");

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshCandles(symbol, interval, 500).catch(() => {});
      if (!active) return;
      getCandles(symbol, interval, 300)
        .then((c) => {
          if (active && c.length >= 5) setData(toChart(c));
        })
        .catch(() => {});
      getSeries(symbol, interval, 300)
        .then((s) => {
          if (!active || s.error) return;
          const toSec = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
          setEma50(
            s.points
              .filter((p) => p.ema50 != null)
              .map((p) => ({ time: toSec(p.openTime), value: p.ema50 as number })),
          );
          setEma200(
            s.points
              .filter((p) => p.ema200 != null)
              .map((p) => ({ time: toSec(p.openTime), value: p.ema200 as number })),
          );
        })
        .catch(() => {});
    })();
    return () => {
      active = false;
    };
  }, [symbol, interval]);

  useEffect(() => {
    const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@ticker`);
    ws.onmessage = (e) => {
      const t = JSON.parse(e.data);
      const p = parseFloat(t.c);
      setLivePrice(p);
      setAccount((a) => executeOrders(a, symbol, p));
    };
    return () => ws.close();
  }, [symbol, setAccount]);

  const currentPrice = livePrice ?? data[data.length - 1]?.close ?? 0;
  const holdings = holdingsOf(account.positions, symbol);

  function handleSubmit(values: { side: OrderSide; type: OrderType; price: number; amount: number }) {
    const isExitType = values.type === "stop" || values.type === "tp";
    const effectiveSide: OrderSide = isExitType ? "sell" : values.side;
    setAccount((a) =>
      submitOrder(a, {
        symbol,
        side: effectiveSide,
        type: values.type,
        price: Number(values.price) || 0,
        amount: Number(values.amount) || 0,
        currentPrice,
        holdings,
      }),
    );
  }

  function cancel(id: string) {
    setAccount((a) => ({
      ...a,
      orders: a.orders.map((o) => (o.id === id ? { ...o, status: "canceled" as const } : o)),
    }));
  }

  const openOrders = account.orders.filter((o) => o.status === "open");
  const history = account.orders.filter((o) => o.status === "filled");

	return (
		<div>
			<div className="mb-6">
				<h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Trading</h1>
				<p className="text-sm text-muted mt-1">
					Practica tus operaciones con dinero virtual y sin riesgo.
				</p>
			</div>

			<div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-5 sm:mb-6">
				<SymbolSearch value={symbol} onChange={setSymbol} />
				<div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full">
					{INTERVALS.map((tf) => (
						<button
							key={tf}
							onClick={() => setInterval(tf)}
							className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${interval === tf ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"}`}
						>
							{tf.toUpperCase()}
						</button>
					))}
				</div>
				<div className="ml-auto text-sm">
					<span className="text-muted">Balance: </span>
					<span className="font-semibold tabular-nums">${account.balance.toFixed(2)}</span>
				</div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
				<div className="lg:col-span-2 rounded-xl border border-line bg-surface p-3 sm:p-4">
					<div className="flex items-baseline gap-2 mb-2">
						<span className="text-xl font-semibold tabular-nums">
							{currentPrice
								? currentPrice.toLocaleString("en-US", { maximumFractionDigits: 4 })
								: "—"}
						</span>
						<span className="text-xs text-muted">USD</span>
					</div>
					<Chart data={data} livePrice={livePrice} interval={interval} ema50={ema50} ema200={ema200} />
					<ChartLegend />
				</div>

				<div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
					<Formik
						initialValues={{ side: "buy" as OrderSide, type: "market" as OrderType, price: 0, amount: 100 }}
						validate={zodValidator(orderSchema)}
						onSubmit={(values) => handleSubmit(values)}
					>
						{({ values, setFieldValue }) => {
							const isExitType = values.type === "stop" || values.type === "tp";
							const effectiveSide: OrderSide = isExitType ? "sell" : values.side;
							const amount = Number(values.amount) || 0;
							const price = Number(values.price) || 0;
							const qty =
								values.type === "market" && values.side === "buy"
									? currentPrice
										? amount / currentPrice
										: 0
									: amount;
							const total =
								values.type === "market" && values.side === "buy"
									? amount
									: qty * (values.type === "market" ? currentPrice : price);
							const fieldLabel =
								values.type === "market"
									? values.side === "buy"
										? "Monto a invertir (USD)"
										: "Cantidad a vender"
									: values.type === "limit"
										? "Cantidad"
										: "Cantidad (protección)";
							const targetPrice = currentPrice ? currentPrice * (1 + tpPct / 100) : 0;
							const expectedGain = (targetPrice - currentPrice) * (amount / (currentPrice || 1));

							return (
								<Form className="flex flex-col gap-4">
									{/* Tipo de orden */}
									<div className="grid grid-cols-4 gap-1 rounded-lg bg-elevated p-1 mb-3">
										{ORDER_TYPES.map((t) => (
											<button
												type="button"
												key={t.key}
												onClick={() => setFieldValue("type", t.key)}
												className={`py-1.5 rounded-md text-xs font-semibold transition-colors ${values.type === t.key ? "bg-primary text-white" : "text-muted hover:text-fg"}`}
											>
												{t.label}
											</button>
										))}
									</div>

									{/* Comprar / Vender */}
									{!isExitType && (
										<div className="flex rounded-lg bg-elevated p-1 mb-4">
											<button
												type="button"
												onClick={() => setFieldValue("side", "buy")}
												className={`flex-1 py-1.5 rounded-md text-sm font-semibold transition-colors ${values.side === "buy" ? "bg-good text-white" : "text-muted hover:text-fg"}`}
											>
												Comprar
											</button>
											<button
												type="button"
												onClick={() => setFieldValue("side", "sell")}
												className={`flex-1 py-1.5 rounded-md text-sm font-semibold transition-colors ${values.side === "sell" ? "bg-bad text-white" : "text-muted hover:text-fg"}`}
											>
												Vender
											</button>
										</div>
									)}

									{values.type !== "market" && (
										<div className="flex flex-col gap-1.5">
											<label className="text-sm text-muted">
												{values.type === "stop"
													? "Precio de disparo"
													: values.type === "tp"
														? "Precio objetivo"
														: "Precio límite"}
											</label>
											<Field name="price" type="number" placeholder={String(currentPrice || 0)} className={inputClass} />
											<ErrorMessage name="price" component="div" className="text-xs text-bad" />
										</div>
									)}

									<div className="flex flex-col gap-1.5">
										<div className="flex justify-between">
											<label className="text-sm text-muted">{fieldLabel}</label>
											{effectiveSide === "sell" && (
												<button type="button" onClick={() => setFieldValue("amount", holdings)} className="text-xs text-accent hover:underline">
													Max
												</button>
											)}
										</div>
										<Field name="amount" type="number" className={inputClass} />
										<ErrorMessage name="amount" component="div" className="text-xs text-bad" />
										{effectiveSide === "sell" && (
											<span className="text-xs text-muted">Disponible: {holdings.toFixed(6)}</span>
										)}
									</div>

									<div className="flex justify-between text-sm">
										<span className="text-muted">Precio aprox.</span>
										<span className="tabular-nums">
											{(values.type === "market" ? currentPrice : price || currentPrice).toLocaleString("en-US", { maximumFractionDigits: 4 })}
										</span>
									</div>
									<div className="flex justify-between text-sm">
										<span className="text-muted">Total</span>
										<span className="tabular-nums font-medium">${total.toFixed(2)}</span>
									</div>

									<button
										type="submit"
										className={`px-4 py-2.5 rounded-lg font-semibold text-white transition-colors ${effectiveSide === "buy" ? "bg-good hover:bg-good/90" : "bg-bad hover:bg-bad/90"}`}
									>
										{values.type === "market"
											? effectiveSide === "buy"
												? `Comprar ${symbol.replace("USDT", "")}`
												: `Vender ${symbol.replace("USDT", "")}`
											: `Colocar ${ORDER_TYPES.find((t) => t.key === values.type)?.label}`}
									</button>

									{/* Expectativa de ganancia */}
									<div className="mt-5 pt-4 border-t border-line">
										<h3 className="text-sm font-medium mb-3">Expectativa de ganancia</h3>
										<div className="grid grid-cols-2 gap-3">
											<label className="flex flex-col gap-1.5">
												<span className="text-xs text-muted">TP (%)</span>
												<input
													type="number"
													value={tpPct}
													onChange={(e) => setTpPct(parseFloat(e.target.value) || 0)}
													className={inputClass}
												/>
											</label>
											<label className="flex flex-col gap-1.5">
												<span className="text-xs text-muted">T períodos</span>
												<input
													type="number"
													value={periods}
													onChange={(e) => setPeriods(parseFloat(e.target.value) || 0)}
													className={inputClass}
												/>
											</label>
										</div>
										<div className="flex flex-col gap-1.5 mt-3 text-sm">
											<div className="flex justify-between">
												<span className="text-muted">Precio objetivo</span>
												<span className="tabular-nums">{targetPrice.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-muted">Ganancia esperada</span>
												<span className="tabular-nums text-good">+${expectedGain.toFixed(2)}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-muted">En {periods} períodos</span>
												<span className="tabular-nums text-accent">+{tpPct}%</span>
											</div>
										</div>
									</div>
								</Form>
							);
						}}
					</Formik>
				</div>
			</div>

			{/* Pestañas */}
			<div className="mt-6">
				<div className="flex items-center gap-1 overflow-x-auto pb-1 mb-4">
					{(
						[
							["posiciones", "Posiciones"],
							["ordenes", "Órdenes abiertas"],
							["historial", "Historial"],
						] as const
					).map(([k, label]) => (
						<button
							key={k}
							onClick={() => setTab(k)}
							className={`shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${tab === k ? "bg-primary text-white" : "bg-surface text-muted hover:text-fg border border-line"}`}
						>
							{label}
							{k === "ordenes" && openOrders.length > 0 ? ` (${openOrders.length})` : ""}
						</button>
					))}
				</div>

				{tab === "posiciones" && (
					<div className="rounded-xl border border-line overflow-x-auto bg-surface">
						{account.positions.length === 0 ? (
							<p className="p-5 text-sm text-muted">No tenés posiciones abiertas.</p>
						) : (
							<table className="w-full text-sm min-w-[520px]">
								<thead>
									<tr className="bg-surface text-muted text-left border-b border-line">
										<th className="px-4 py-3 font-medium">Activo</th>
										<th className="px-4 py-3 font-medium text-right">Cantidad</th>
										<th className="px-4 py-3 font-medium text-right">Entrada</th>
										<th className="px-4 py-3 font-medium text-right">P&L</th>
									</tr>
								</thead>
								<tbody>
									{account.positions.map((p) => {
										const cur = p.symbol === symbol ? currentPrice : p.entryPrice;
										const pnl = (cur - p.entryPrice) * p.quantity;
										return (
											<tr key={p.id} className="border-b border-line last:border-0">
												<td className="px-4 py-3 font-medium">{p.symbol}</td>
												<td className="px-4 py-3 text-right tabular-nums">
													{p.quantity.toFixed(6)}
												</td>
												<td className="px-4 py-3 text-right tabular-nums">
													{p.entryPrice.toLocaleString("en-US", { maximumFractionDigits: 4 })}
												</td>
												<td className="px-4 py-3 text-right tabular-nums">
													<span className={pnl >= 0 ? "text-good" : "text-bad"}>
														{pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}
													</span>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						)}
					</div>
				)}

				{tab === "ordenes" && (
					<div className="rounded-xl border border-line overflow-x-auto bg-surface">
						{openOrders.length === 0 ? (
							<p className="p-5 text-sm text-muted">No tenés órdenes pendientes.</p>
						) : (
							<table className="w-full text-sm min-w-[520px]">
								<thead>
									<tr className="bg-surface text-muted text-left border-b border-line">
										<th className="px-4 py-3 font-medium">Activo</th>
										<th className="px-4 py-3 font-medium">Tipo</th>
										<th className="px-4 py-3 font-medium">Lado</th>
										<th className="px-4 py-3 font-medium text-right">Precio</th>
										<th className="px-4 py-3 font-medium text-right">Cantidad</th>
										<th className="px-4 py-3"></th>
									</tr>
								</thead>
								<tbody>
									{openOrders.map((o) => (
										<tr key={o.id} className="border-b border-line last:border-0">
											<td className="px-4 py-3 font-medium">{o.symbol}</td>
											<td className="px-4 py-3">
												{ORDER_TYPES.find((t) => t.key === o.type)?.label}
											</td>
											<td className="px-4 py-3">
												<span className={o.side === "buy" ? "text-good" : "text-bad"}>
													{o.side === "buy" ? "Compra" : "Venta"}
												</span>
											</td>
											<td className="px-4 py-3 text-right tabular-nums">
												{o.price?.toLocaleString("en-US", { maximumFractionDigits: 4 })}
											</td>
											<td className="px-4 py-3 text-right tabular-nums">{o.quantity.toFixed(6)}</td>
											<td className="px-4 py-3 text-right">
												<button
													onClick={() => cancel(o.id)}
													className="text-xs text-muted hover:text-bad transition-colors"
												>
													cancelar
												</button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				)}

				{tab === "historial" && (
					<div className="rounded-xl border border-line overflow-x-auto bg-surface">
						{history.length === 0 ? (
							<p className="p-5 text-sm text-muted">Todavía no ejecutaste órdenes.</p>
						) : (
							<table className="w-full text-sm min-w-[520px]">
								<thead>
									<tr className="bg-surface text-muted text-left border-b border-line">
										<th className="px-4 py-3 font-medium">Fecha</th>
										<th className="px-4 py-3 font-medium">Activo</th>
										<th className="px-4 py-3 font-medium">Tipo</th>
										<th className="px-4 py-3 font-medium">Lado</th>
										<th className="px-4 py-3 font-medium text-right">Precio</th>
										<th className="px-4 py-3 font-medium text-right">Cantidad</th>
									</tr>
								</thead>
								<tbody>
									{history.map((o) => (
										<tr key={o.id} className="border-b border-line last:border-0">
											<td className="px-4 py-3 text-muted tabular-nums">{o.createdAt}</td>
											<td className="px-4 py-3 font-medium">{o.symbol}</td>
											<td className="px-4 py-3">
												{ORDER_TYPES.find((t) => t.key === o.type)?.label}
											</td>
											<td className="px-4 py-3">
												<span className={o.side === "buy" ? "text-good" : "text-bad"}>
													{o.side === "buy" ? "Compra" : "Venta"}
												</span>
											</td>
											<td className="px-4 py-3 text-right tabular-nums">
												{o.price?.toLocaleString("en-US", { maximumFractionDigits: 4 })}
											</td>
											<td className="px-4 py-3 text-right tabular-nums">{o.quantity.toFixed(6)}</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
