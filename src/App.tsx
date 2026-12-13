import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { ToastProvider } from "./components/Toast";
import { ClinicProvider } from "./store/clinic-store";
import { Dashboard } from "./pages/Dashboard";
import { Appointments } from "./pages/Appointments";
import { Patients } from "./pages/Patients";
import { Doctors } from "./pages/Doctors";
import { Billing } from "./pages/Billing";
import { Analytics } from "./pages/Analytics";

const Router = import.meta.env.BASE_URL === "./" ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <ClinicProvider>
      <ToastProvider>
        <Router>
          <AppLayout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/patients" element={<Patients />} />
              <Route path="/doctors" element={<Doctors />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </Router>
      </ToastProvider>
    </ClinicProvider>
  );
}
