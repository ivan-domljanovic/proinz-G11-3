//ovo će bit str profila s izbronikom (moje rez, moje recenzije, kalendar...)
import {NavLink, Outlet} from "react-router";

const stavke=[
    { do: "/moj-racun", naziv: "Pregled",
      ikona: <Ikona><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></Ikona> },
    { do: "/moj-racun/rezervacije", naziv: "Moje rezervacije",
      ikona: <Ikona><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M15 6v12" strokeDasharray="2 2" /></Ikona> },
    { do: "/moj-racun/recenzije", naziv: "Moje recenzije",
      ikona: <Ikona><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z" /></Ikona> },
    { do: "/moj-racun/kalendar", naziv: "Kalendar",
      ikona: <Ikona><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Ikona> },
    { do: "/moj-racun/profil", naziv: "Profil",
      ikona: <Ikona><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Ikona> },
];

function Ikona({ children }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {children}
        </svg>
    );
}

export default function MojRacun() {
    return (
        <div className="moj-racun">
            <aside className="racun-izbornik">
                <p className="nadnaslov">MOJ RAČUN</p>
                <nav aria-label="Moj račun">
                    {stavke.map((s) => (
                        <NavLink key={s.do} to={s.do} end>
                            {s.ikona}
                            <span>{s.naziv}</span>
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <div className="racun-sadrzaj">
                <Outlet />
            </div>
        </div>
    );
}




