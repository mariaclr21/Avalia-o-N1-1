import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { CheckoutLine, ProductView } from "../api.js";
import { checkout, fetchProducts } from "../api.js";

type Cart = Record<string, { product: ProductView; quantity: number }>;

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ShopPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductView[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [degraded, setDegraded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchProducts();
        if (cancelled) return;
        setProducts(data.products);
        setNotes(data.notes);
        setDegraded(data.degraded);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erro ao carregar.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalCents = useMemo(() => {
    return Object.values(cart).reduce((s, l) => s + l.product.priceCents * l.quantity, 0);
  }, [cart]);

  function addToCart(p: ProductView) {
    setCart((prev) => {
      const cur = prev[p.id]?.quantity ?? 0;
      return { ...prev, [p.id]: { product: p, quantity: cur + 1 } };
    });
  }

  function dec(p: ProductView) {
    setCart((prev) => {
      const cur = prev[p.id]?.quantity ?? 0;
      if (cur <= 1) {
        const { [p.id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [p.id]: { product: p, quantity: cur - 1 } };
    });
  }

  async function onCheckout() {
    const lines: CheckoutLine[] = Object.values(cart).map((l) => ({
      productId: l.product.id,
      quantity: l.quantity,
      unitPriceCents: l.product.priceCents,
    }));
    if (!lines.length) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await checkout(lines);
      navigate("/sucesso", { state: result });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout falhou.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">MVP • Arquitetura híbrida</p>
          <h1>Mercadinho 24h</h1>
          <p className="lede">Compre com calma — checkout síncrono e pós-processamento assíncrono.</p>
        </div>
      </header>

      {(degraded || notes.length > 0) && (
        <div className="banner">
          {notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
          {degraded && !notes.length && <p>Modo degradado: alguns dados podem estar incompletos.</p>}
        </div>
      )}

      {loading && <p className="muted">Carregando vitrine…</p>}
      {error && <p className="error">{error}</p>}

      <div className="layout">
        <section className="grid">
          {products.map((p) => (
            <article key={p.id} className="card">
              <div className="emoji" aria-hidden>
                {p.imageEmoji}
              </div>
              <h2>{p.name}</h2>
              <p className="price">{formatBrl(p.priceCents)}</p>
              <p className="muted small">
                {p.stockAvailable === null
                  ? p.stockNote ?? "Estoque indisponível"
                  : `Em estoque: ${p.stockAvailable}`}
              </p>
              <button type="button" className="primary" onClick={() => addToCart(p)}>
                Adicionar ao carrinho
              </button>
            </article>
          ))}
        </section>

        <aside className="cart">
          <h2>Resumo</h2>
          {!Object.keys(cart).length && <p className="muted">Seu carrinho está vazio.</p>}
          <ul>
            {Object.values(cart).map((line) => (
              <li key={line.product.id}>
                <div>
                  <strong>{line.product.name}</strong>
                  <div className="muted small">
                    {line.quantity} × {formatBrl(line.product.priceCents)}
                  </div>
                </div>
                <div className="row">
                  <button type="button" className="ghost" onClick={() => dec(line.product)}>
                    −
                  </button>
                  <button type="button" className="ghost" onClick={() => addToCart(line.product)}>
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="divider" />
          <div className="total">
            <span>Total</span>
            <strong>{formatBrl(totalCents)}</strong>
          </div>
          <button
            type="button"
            className="primary block"
            disabled={!Object.keys(cart).length || submitting}
            onClick={() => void onCheckout()}
          >
            {submitting ? "Processando…" : "Finalizar compra"}
          </button>
        </aside>
      </div>
    </div>
  );
}
