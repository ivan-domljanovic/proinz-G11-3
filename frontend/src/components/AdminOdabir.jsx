import { useState } from "react";

export default function AdminOdabir({ naziv, opcije, odabrani, onChange, novaStavka, bezPretrage = false }) {
    const [unos, setUnos] = useState("");
    const [odabranaOpcija, setOdabranaOpcija] = useState(null);
    const [novaPolja, setNovaPolja] = useState(null);
    const [greska, setGreska] = useState("");

    const upit = unos.trim().toLocaleLowerCase("hr");
    const dostupne = opcije.filter(({ id }) => !odabrani.includes(id));
    const prijedlozi = upit && !bezPretrage
        ? dostupne.filter((opcija) => opcija.naziv.toLocaleLowerCase("hr").includes(upit))
        : [];
    const postojeceIme = opcije.some((opcija) => opcija.naziv.toLocaleLowerCase("hr") === upit);
    const stavkaZaDodati = odabranaOpcija ?? (prijedlozi.length === 1 ? prijedlozi[0] : null);

    async function promijeni(ids) {
        setGreska("");
        try {
            await onChange(ids);
            return true;
        } catch (error) {
            setGreska(error.message);
            return false;
        }
    }

    async function dodaj(opcija) {
        if (!await promijeni([...odabrani, opcija.id])) return;
        setUnos("");
        setOdabranaOpcija(null);
        setNovaPolja(null);
    }

    function dodajAtrakciju() {
        const opcija = opcije.find((stavka) => stavka.naziv.toLocaleLowerCase("hr") === upit);
        if (!opcija) {
            setGreska("Atrakcija s tim nazivom ne postoji. Upiši naziv postojeće atrakcije.");
        } else if (odabrani.includes(opcija.id)) {
            setGreska("Atrakcija je već dodana.");
        } else {
            void dodaj(opcija);
        }
    }

    async function kreiraj() {
        const podaci = { naziv: unos.trim() };
        for (const { ime, tip, min, max } of novaStavka.polja) {
            const tekst = (novaPolja[ime] ?? "").trim();
            const vrijednost = tip === "number" ? Number(tekst) : tekst;
            if (!tekst || (tip === "number" && (!Number.isFinite(vrijednost) ||
                vrijednost < min || (max != null && vrijednost > max)))) {
                setGreska("Popuni sva polja ispravnim vrijednostima.");
                return;
            }
            podaci[ime] = vrijednost;
        }
        try {
            const opcija = await novaStavka.spremi(podaci);
            setNovaPolja(null);
            await dodaj(opcija);
        } catch (error) {
            setGreska(error.message);
        }
    }

    return (
        <fieldset className="admin-odabir">
            <legend>{naziv}</legend>
            <div className="admin-unos-stavke">
                <label>
                    {bezPretrage ? "Naziv atrakcije" : `Pretraži · ${naziv.toLocaleLowerCase("hr")}`}
                    <input type="text" value={unos} autoComplete="off"
                           onChange={(event) => {
                               setUnos(event.target.value);
                               setOdabranaOpcija(null);
                               setNovaPolja(null);
                               setGreska("");
                           }}
                           onKeyDown={(event) => {
                               if (event.key !== "Enter") return;
                               event.preventDefault();
                               if (bezPretrage && upit && !novaPolja) dodajAtrakciju();
                               else if (stavkaZaDodati) void dodaj(stavkaZaDodati);
                           }} />
                </label>
                {bezPretrage ? (
                    <button type="button" className="gumb-natrag" disabled={!upit || Boolean(novaPolja)}
                            onClick={dodajAtrakciju}>
                        Dodaj atrakciju
                    </button>
                ) : (
                    <button type="button" className="gumb-natrag" disabled={!stavkaZaDodati}
                            onClick={() => void dodaj(stavkaZaDodati)}>
                        Dodaj
                    </button>
                )}
            </div>

            {prijedlozi.length > 0 && !odabranaOpcija && (
                <ul className="admin-prijedlozi" aria-label="Prijedlozi">
                    {prijedlozi.map((opcija) => (
                        <li key={opcija.id}>
                            <button type="button" className="gumb-natrag" onClick={() => {
                                setOdabranaOpcija(opcija);
                                setUnos(opcija.naziv);
                            }}>
                                {opcija.naziv}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {!bezPretrage && upit && prijedlozi.length === 0 && !novaPolja && (
                <div>
                    {novaStavka && !postojeceIme ? (
                        <button type="button" className="gumb-natrag" onClick={() => setNovaPolja({})}>
                            {novaStavka.oznaka}
                        </button>
                    ) : <p>Nema dostupnog rezultata za taj unos.</p>}
                </div>
            )}
            {novaPolja && (
                <>
                    {novaStavka.polja.map(({ ime, oznaka, tip, min, max }) => (
                        <label key={ime}>
                            {oznaka}
                            <input type={tip} min={min} max={max} step={tip === "number" ? "any" : undefined}
                                   value={novaPolja[ime] ?? ""}
                                   onKeyDown={(event) => {
                                       if (event.key === "Enter") event.preventDefault();
                                   }}
                                   onChange={(event) => setNovaPolja((prethodna) => ({
                                       ...prethodna,
                                       [ime]: event.target.value,
                                   }))} />
                        </label>
                    ))}
                    <div className="admin-akcije">
                        <button type="button" className="admin-gumb" onClick={kreiraj}>
                            Stvori i dodaj
                        </button>
                        <button type="button" className="gumb-natrag" onClick={() => setNovaPolja(null)}>
                            Odustani od nove stavke
                        </button>
                    </div>
                </>
            )}
            {greska && <p className="greska" role="alert">{greska}</p>}
            {odabrani.length > 0 && (
                <ul className="admin-povezane-stavke" aria-label={naziv}>
                    {odabrani.map((id) => {
                        const oznaka = opcije.find((opcija) => opcija.id === id)?.naziv ?? `ID ${id}`;
                        return (
                            <li key={id}>
                                <span>{oznaka}</span>
                                <button type="button" className="gumb-natrag" aria-label={`Ukloni ${oznaka}`}
                                        onClick={() => void promijeni(odabrani.filter((stavka) => stavka !== id))}>
                                    Ukloni
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </fieldset>
    );
}
