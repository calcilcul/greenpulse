import { BrowserRouter } from "react-router-dom";
import { ActivePlantProvider } from "./context/ActivePlantContext";
import { AuthProvider } from "./context/AuthContext";
import { AppRoutes } from "./routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ActivePlantProvider>
          <AppRoutes />
        </ActivePlantProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
