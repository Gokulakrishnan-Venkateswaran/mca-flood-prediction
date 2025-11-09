import React, { useState } from "react";
import Navbar from "./components/Navbar";
import HomeView from "./views/HomeView";
import MapViewPage from "./views/MapViewPage";
import ChartView from "./views/ChartView";

type View = "home" | "map" | "chart";

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>("home");

  const renderView = () => {
    switch (currentView) {
      case "map":
        return <MapViewPage />;
      case "chart":
        return <ChartView />;
      case "home":
      default:
        return <HomeView onDemoStart={() => setCurrentView("map")} />;
    }
  };

  return (
    <>
      <Navbar currentView={currentView} onNavClick={setCurrentView} />
      <div className="container-fluid py-3">
        {renderView()}
        <footer className="footer">Design by <span className="bold">Gokulakrishnan Venkateswaran</span> for MCA Final Semester Project</footer>
      </div>
    </>
  );
};

export default App;