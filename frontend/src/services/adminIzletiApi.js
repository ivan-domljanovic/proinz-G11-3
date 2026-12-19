const API_URL = import.meta.env.VITE_API_URL ?? "";
export async function zahtjev(url, options ={}){
    const odgovor = await fetch(url, {
        ...options,
        credentials: "include",
        redirect: "manual"
    })

    if(odgovor.status===401 || odgovor.type === "opaqueredirect"){
        throw new Error("Potrebna je prijava.");
    }

    if (odgovor.status === 403) {
        throw new Error("Nemate ovlasti za ovu radnju.");
    }

    if (!odgovor.ok) {
        const podaci = await odgovor.json().catch(() => null);

        throw new Error(
            podaci?.message ||
            `Radnja nije uspjela (HTTP ${odgovor.status}).`
        );
    }

    if (odgovor.status === 204) return null;

    return odgovor.json();
}


export function dohvatiAdminKorisnika(signal) {
    return zahtjev(`${API_URL}/api/me`, { signal });
}

export function dohvatiPonuduZaUpravljanje(signal, samoMoji = false) {
    return zahtjev(samoMoji ? `${API_URL}/api/izleti/moji` : `${API_URL}/api/izleti`, { signal });
}

export function dohvatiIzletZaUpravljanje(id, signal) {
    return zahtjev(`${API_URL}/api/izleti/${encodeURIComponent(id)}`, { signal });
}

export function spremiIzlet(id,podaci){
    return zahtjev(
        id == null ? `${API_URL}/api/izleti` : `${API_URL}/api/izleti/${id}`,{
            method: "POST",
            headers: {
                "Content-Type":"application/json"
            },
            body: JSON.stringify(podaci)
        }
    )
}

export async function obrisiIzlet(id) {
    const termini = await dohvatiTermineZaUpravljanje(id);
    let obrisano = 0;

    for (const termin of termini) {
        try {
            await obrisiTermin(termin.id);
            obrisano += 1;
        } catch (error) {
            throw new Error(
                `Izlet nije obrisan jer brisanje termina #${termin.id} nije uspjelo. ` +
                `Obrisano termina: ${obrisano} od ${termini.length}. ${error.message}`
            );
        }
    }

    try {
        await zahtjev(`${API_URL}/api/izleti/${id}`, { method: "DELETE" });
    } catch (error) {
        throw new Error(`Izlet nije obrisan. Obrisano termina: ${obrisano}. ${error.message}`);
    }
}

export function dohvatiTermineZaUpravljanje(izletId, signal) {
    return zahtjev(`${API_URL}/api/izleti/${izletId}/termini`, { signal });
}

export function spremiTermin(id, podaci) {
    return zahtjev(
        id == null ? `${API_URL}/api/termini` : `${API_URL}/api/termini/${id}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(podaci),
        }
    );
}

export async function dohvatiVodice(signal, organizator = false) {
    if (organizator) {
        const termini = await zahtjev(`${API_URL}/api/termini`, { signal });
        const jedinstveni = new Map(termini.flatMap(({ vodici }) =>
            (vodici ?? []).map(({ id, ime, prezime }) => [id, { id, naziv: `${ime} ${prezime}` }])
        ));
        return [...jedinstveni.values()];
    }

    const korisnici = await zahtjev(`${API_URL}/api/admin/korisnici`, { signal });
    return korisnici.filter(({ uloge }) => uloge.includes("VODIC"))
        .map(({ id, ime, prezime }) => ({ id, naziv: `${ime} ${prezime}` }));
}

export function obrisiTermin(id) {
    return zahtjev(`${API_URL}/api/termini/${id}`, {
        method: "DELETE",
    });
}


export function dohvatiAtrakcije(signal) {
    return zahtjev(`${API_URL}/api/atrakcije`, { signal });
}

export function dohvatiDodatneUsluge(signal) {
    return zahtjev(`${API_URL}/api/dodatne-usluge`, { signal });
}

export function kreirajDodatnuUslugu(podaci) {
    return zahtjev(`${API_URL}/api/dodatne-usluge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(podaci),
    });
}

export async function spremiDodatneUslugeIzleta(id, dodatneUsluge) {
    const { naziv, opis, kategorijaAktivnosti, lokacija } = await dohvatiIzletZaUpravljanje(id);
    return spremiIzlet(id, { naziv, opis, kategorijaAktivnosti, lokacija, dodatneUsluge });
}
