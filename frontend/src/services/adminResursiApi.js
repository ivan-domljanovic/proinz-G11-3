import { zahtjev } from "./adminIzletiApi.js";
const API_URL = import.meta.env.VITE_API_URL ?? "";

//popis svih resursa
export function dohvatiResurse(signal) {
    return zahtjev(`${API_URL}/api/resursi`, { signal });
}

//dodaj novi resurs 
export function dodajResurs(podaci) {
    return zahtjev(`${API_URL}/api/resursi`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(podaci),
    });
}

//mijenjanje postojeceg resursa
export function izmijeniResurs(id, podaci) {
    return zahtjev(`${API_URL}/api/resursi/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(podaci),
    });
}

//brisanje resursa
export function obrisiResurs(id) {
    return zahtjev(`${API_URL}/api/resursi/${encodeURIComponent(id)}`, { method: "DELETE" });
}