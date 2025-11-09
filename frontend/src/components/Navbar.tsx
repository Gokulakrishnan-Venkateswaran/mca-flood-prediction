import React from "react";

type View = "home" | "map" | "chart";

type Props = {
    currentView: View;
    onNavClick: (view: View) => void;
};

const Navbar: React.FC<Props> = ({ currentView, onNavClick }) => {
    const navItem = (view: View, label: string) => (
        <li className="nav-item">
            <a 
                className={`nav-link ${currentView === view ? 'active' : ''} text-white`} 
                aria-current={currentView === view ? 'page' : undefined}
                onClick={() => onNavClick(view)} 
                href="#"
            >
                {label}
            </a>
        </li>
    );

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
            <div className="container-fluid">
                <a className="navbar-brand" href="#" onClick={() => onNavClick("home")}>
                    🌊 AI Flood Predictor
                </a>
                <div className="collapse navbar-collapse">
                    <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                        {navItem("home", "Home")}
                        {navItem("map", "Map Demo")}
                        {navItem("chart", "Data Visualization")}
                    </ul>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;