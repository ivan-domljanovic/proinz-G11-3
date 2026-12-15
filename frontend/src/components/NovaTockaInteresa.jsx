import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function NovaTockaInteresa({ onDodaj }) {
    const elementKarte = useRef(null);
    const [naziv, setNaziv] = useState("");
    const [opis, setOpis] = useState("");
    const [lokacija, setLokacija] = useState(null);
    const [greska, setGreska] = useState("");
    const [spremanje, setSpremanje] = useState(false);

    useEffect(() => {
        const karta = L.map(elementKarte.current).setView([45.81, 15.98], 8);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19,
        }).addTo(karta);
        const oznaka = L.circleMarker(karta.getCenter(), { radius: 8 });
        karta.on("click", ({ latlng }) => {
            oznaka.setLatLng(latlng).addTo(karta);
            setLokacija(karta.wrapLatLng(latlng));
        });
        return () => karta.remove();
    }, []);

    async function dodaj() {
        if (spremanje || !lokacija || !naziv.trim() || !opis.trim()) return;
        setSpremanje(true);
        setGreska("");
        try {
            await onDodaj({
                naziv: naziv.trim(), opis: opis.trim(),
                latitude: lokacija.lat, longitude: lokacija.lng,
            });
        } catch (error) {
            setGreska(error.message);
        } finally {
            setSpremanje(false);
        }
    }

    return (
        <fieldset className="admin-odabir admin-siroko-polje" disabled={spremanje}>
            <legend>Nova točka interesa</legend>
            <label>Naziv<input value={naziv} onChange={(event) => setNaziv(event.target.value)} /></label>
            <label>Opis<textarea value={opis} onChange={(event) => setOpis(event.target.value)} /></label>
            <div ref={elementKarte} className="admin-karta-tocke" aria-label="Karta za odabir točke interesa" />
            <p role="status">{lokacija ? "Lokacija odabrana." : "Klikni na kartu za odabir lokacije."}</p>
            {greska && <p role="alert" className="poruka greska">{greska}</p>}
            <button type="button" className="admin-gumb" onClick={dodaj}
                    disabled={!lokacija || !naziv.trim() || !opis.trim()}>Dodaj točku interesa</button>
        </fieldset>
    );
}
