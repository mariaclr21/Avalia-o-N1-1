import { useLocation, useNavigate } from "react-router-dom";
import type { CheckoutResponse } from "../api.js";

function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function SuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const data = location.state as CheckoutResponse | undefined;

  if (!data?.orderId) {
    return (
      <div className="page narrow">
        <h1>Pedido não encontrado</h1>
        <p className="muted">Abra a loja e finalize uma compra para ver esta tela.</p>
        <button type="button" className="primary" onClick={() => navigate("/")}>
          Voltar à loja
        </button>
      </div>
    );
  }

  return (
    <div className="page narrow">
      <div className="success-hero">
        <div className="big-emoji" aria-hidden>
          ✅
        </div>
        <h1>Compra concluída</h1>
        <p className="lede">
          Pagamento confirmado de forma síncrona. Estoque e notificações seguem em processamento
          assíncrono na fila.
        </p>
      </div>

      <div className="card receipt">
        <p>
          <span className="muted">Pedido</span>
          <br />
          <code>{data.orderId}</code>
        </p>
        <p>
          <span className="muted">Pagamento</span>
          <br />
          <code>{data.paymentId}</code>
        </p>
        <p>
          <span className="muted">Total</span>
          <br />
          <strong>{formatBrl(data.amountCents)}</strong>
        </p>
      </div>

      <button type="button" className="ghost block" onClick={() => navigate("/")}>
        Nova compra
      </button>
    </div>
  );
}
