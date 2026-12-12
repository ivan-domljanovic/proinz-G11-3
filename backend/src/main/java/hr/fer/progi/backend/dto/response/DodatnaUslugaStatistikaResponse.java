package hr.fer.progi.backend.dto.response;

public record DodatnaUslugaStatistikaResponse(
        String naziv,
        Double cijena,
        Double postotakRezervacijaSOdabranomUslugom,
        Integer brojProdanih,
        Double prihod
) {
}
