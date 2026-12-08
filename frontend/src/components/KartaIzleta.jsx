import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/karta-izleta.css";

const ikonaIzleta = L.divIcon({
    className: "oznaka-izleta",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

function imaKoordinate({ latitude, longitude }) {
    return Number.isFinite(latitude) && Math.abs(latitude) <= 90
        && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

function grupirajIzlete(izleti) {
    const lokacije = new Map();
    const bezKoordinata = [];

    for (const izlet of izleti) {
        const atrakcija = izlet.atrakcije?.find(imaKoordinate);
        if (!atrakcija) {
            bezKoordinata.push(izlet);
            continue;
        }

        const koordinate = [atrakcija.latitude, atrakcija.longitude];
        const kljuc = koordinate.join(",");
        if (!lokacije.has(kljuc)) {
            lokacije.set(kljuc, { koordinate, izleti: [] });
        }
        lokacije.get(kljuc).izleti.push(izlet);
    }

    return { lokacije, bezKoordinata };
}

export default function KartaIzleta({ izleti }) {
    const spremnik = useRef(null);
    const [odabranaLokacija, setOdabranuLokaciju] = useState(null);
    const { lokacije, bezKoordinata } = useMemo(() => grupirajIzlete(izleti), [izleti]);
    const odabraniIzleti = lokacije.get(odabranaLokacija)?.izleti;

    useEffect(() => {
        if (!spremnik.current) return;

        const karta = L.map(spremnik.current, { scrollWheelZoom: false });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(karta);

        for (const [kljuc, lokacija] of lokacije) {
            const nazivi = lokacija.izleti.map((izlet) => izlet.naziv).join(", ");
            L.marker(lokacija.koordinate, { icon: ikonaIzleta, title: nazivi })
                .addTo(karta)
                .on("click", () => setOdabranuLokaciju(kljuc));
        }

        const granice = L.latLngBounds(Array.from(lokacije.values(), ({ koordinate }) => koordinate));
        karta.fitBounds(granice, { padding: [32, 32], maxZoom: 13 });

        return () => karta.remove();
    }, [lokacije]);

    return (
        <div className="karta-izleta">
            {lokacije.size > 0 && (
                <>
                    <div className="karta-izleta-prikaz" ref={spremnik} role="region" aria-label="Karta dostupnih izleta" />
                    <div className="karta-izleta-odabir" aria-live="polite">
                        {odabraniIzleti ? (
                            <ul>
                                {odabraniIzleti.map((izlet) => (
                                    <li key={izlet.id}>
                                        <strong>{izlet.naziv}</strong>
                                        {izlet.lokacija && <span> · {izlet.lokacija}</span>}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p>Odaberi oznaku na karti za prikaz izleta na toj lokaciji.</p>
                        )}
                    </div>
                </>
            )}
            {bezKoordinata.length > 0 && (
                <div className="karta-izleta-odabir">
                    <p>Dostupni izleti bez lokacije na karti</p>
                    <ul>
                        {bezKoordinata.map((izlet) => (
                            <li key={izlet.id}>{izlet.naziv}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
