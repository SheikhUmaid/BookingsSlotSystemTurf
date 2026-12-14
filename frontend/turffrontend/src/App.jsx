import { BrowserRouter, Routes, Route } from "react-router-dom";
import BookPage from "./pages/BookPage";
import BookingsPage from "./pages/BookingsPage.jsx";
import BottomNavbar from "./components/shared/BottomNavBar.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import HomePage from "./pages/Home.jsx";
import {Toaster} from "react-hot-toast"
import InstallAppButton from "./components/shared/InstallAppButton.jsx";


function App() {

  return (
    <>
    <Toaster />
    <InstallAppButton />
    <BrowserRouter>
      <main className="min-h-screen bg-surface pb-24 text-on-surface">
        <Routes>
          <Route path="/" element={<HomePage/>} />
          <Route path="/book" element={<BookPage/>} />
          <Route path="/bookings" element={<BookingsPage/>} />
          <Route path="/profile" element={<ProfilePage/>} />
        </Routes>
      </main>

      <BottomNavbar />
    </BrowserRouter>
    </>
  )
}

export default App
