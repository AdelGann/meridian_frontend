import SymbolDetail from "./detail";

export const instant = false;

export default async function DetailPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <SymbolDetail symbol={symbol} />;
}
