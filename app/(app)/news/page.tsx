import NewsList from "@/components/news-list";

export default function NewsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Noticias</h1>
        <p className="text-sm text-muted mt-1">
          Titulares del mercado con sentimiento estimado.
        </p>
      </div>

      <NewsList />

      <p className="text-xs text-muted mt-4">
        Fuente: CoinTelegraph, Decrypt y CryptoSlate (RSS). Sentimiento estimado por palabras clave.
      </p>
    </div>
  );
}
