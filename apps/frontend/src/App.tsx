import { Navigate, Route, Routes } from "react-router-dom";
import { ShopPage } from "./pages/ShopPage.js";
import { SuccessPage } from "./pages/SuccessPage.js";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<ShopPage />} />
      <Route path="/sucesso" element={<SuccessPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
