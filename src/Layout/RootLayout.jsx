
import Footer from '../Components/Common/Footer';
import Navbar from '../Components/Ui/Navbar/Navbar';

import { Outlet } from 'react-router-dom';


const RootLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
       
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default RootLayout;
