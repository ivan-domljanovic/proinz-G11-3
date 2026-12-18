package hr.fer.progi.backend.mapper;

import hr.fer.progi.backend.dto.response.AdminRezervacijaResponse;
import hr.fer.progi.backend.dto.response.RezervacijaResponse;
import hr.fer.progi.backend.model.Rezervacija;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {DodatnaUslugaMapper.class, TerminMapper.class})
public interface RezervacijaMapper {
    RezervacijaResponse toResponse(Rezervacija rezervacija);

    @Mapping(target = "korisnikId", source = "korisnik.id")
    @Mapping(target = "ime", source = "korisnik.ime")
    @Mapping(target = "prezime", source = "korisnik.prezime")
    @Mapping(target = "email", source = "korisnik.email")
    @Mapping(target = "izletId", source = "termin.izlet.id")
    @Mapping(target = "nazivIzleta", source = "termin.izlet.naziv")
    AdminRezervacijaResponse toAdminResponse(Rezervacija rezervacija);
}
