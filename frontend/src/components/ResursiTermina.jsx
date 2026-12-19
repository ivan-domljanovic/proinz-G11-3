import { useEffect, useState } from "react";
import { zahtjev } from "../services/adminIzletiApi";
import { dohvatiResurse } from "../services/adminResursiApi";
const API_URL = import.meta.env.VITE_API_URL ?? "";

export default function ResursiTermina({ terminId }) {
    const [podaci, setPodaci] = useState(null);
    const [greska, setGreska] = useState("");
    const [spremanje, setSpremanje] = useState(false);
    const [resursId, setResursId] = useState("");
    const [kolicina, setKolicina] = useState("1");
    const putanja = `${API_URL}/api/termini/${terminId}/resursi`;
    const dodjela = podaci?.dodjele.find((resurs) => String(resurs.resursId) === resursId);

    useEffect(() => {
        const kontroler = new AbortController();
        const { signal } = kontroler;
        Promise.all([dohvatiResurse(signal), zahtjev(putanja, { signal })])
            .then(([resursi, dodjele]) => {
                if (!signal.aborted) setPodaci({ resursi, dodjele });
            })
            .catch((error) => {
                if (!signal.aborted) setGreska(error.message);
            });
        return () => kontroler.abort();
    }, [putanja]);

    async function promijeni(ukloni = false) {
        if (!resursId || spremanje) return;
        const broj = Number(kolicina);
        if (!ukloni && (!Number.isSafeInteger(broj) || broj < 1)) {
            setGreska("Unesi cijeli broj veći od nule.");
            return;
        }
        setSpremanje(true);
        setGreska("");
        try {
            const url = dodjela ? `${putanja}/${resursId}` : putanja;
            if (ukloni) {
                await zahtjev(url, { method: "DELETE" });
                setPodaci((staro) => ({
                    ...staro, dodjele: staro.dodjele.filter((resurs) => resurs.resursId !== dodjela.resursId),
                }));
                setKolicina("1");
            } else {
                const odgovor = await zahtjev(url, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dodjela ? { kolicina: broj } : { resursId: Number(resursId), kolicina: broj }),
                });
                setPodaci((staro) => ({
                    ...staro,
                    dodjele: [...staro.dodjele.filter((resurs) => resurs.resursId !== odgovor.resursId), odgovor],
                }));
            }
        } catch (error) {
            setGreska(error.message);
        } finally {
            setSpremanje(false);
        }
    }

    return (
        <fieldset className="admin-odabir admin-siroko-polje" disabled={spremanje}>
            <legend>Resursi termina</legend>
            {greska && <p className="poruka greska" role="alert">{greska}</p>}
            {!podaci && !greska && <p role="status">Učitavanje resursa…</p>}
            {podaci && (
                <>
                    <ul className="admin-povezane-stavke">
                        {podaci.dodjele.map((resurs) => (
                            <li key={resurs.resursId}>
                                {resurs.naziv} · {resurs.kolicinaTermin} od {resurs.kolicinaSkladiste}
                            </li>
                        ))}
                    </ul>
                    <label>
                        Resurs
                        <select value={resursId} onChange={(event) => {
                            const id = event.target.value;
                            setResursId(id);
                            const postojeci = podaci.dodjele.find((resurs) => String(resurs.resursId) === id);
                            setKolicina(String(postojeci?.kolicinaTermin ?? 1));
                        }}>
                            <option value="">Odaberi resurs</option>
                            {podaci.resursi.map((resurs) => (
                                <option key={resurs.id} value={resurs.id}>{resurs.naziv} · ukupno {resurs.kolicina}</option>
                            ))}
                        </select>
                    </label>
                    <label>Količina<input inputMode="numeric" value={kolicina}
                                          onChange={(event) => setKolicina(event.target.value)} /></label>
                    <div className="admin-akcije">
                        <button className="admin-gumb" type="button" disabled={!resursId} onClick={() => promijeni()}>
                            {dodjela ? "Spremi količinu" : "Dodijeli resurs"}
                        </button>
                        {dodjela && <button className="gumb-natrag" type="button" onClick={() => promijeni(true)}>
                            Ukloni resurs
                        </button>}
                    </div>
                </>
            )}
        </fieldset>
    );
}
