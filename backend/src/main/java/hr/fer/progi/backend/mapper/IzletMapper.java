package hr.fer.progi.backend.mapper;

import hr.fer.progi.backend.dto.response.IzletDetailResponse;
import hr.fer.progi.backend.model.Izlet;
import hr.fer.progi.backend.model.Termin;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = {TerminMapper.class, AtrakcijaMapper.class, DodatnaUslugaMapper.class})
public interface IzletMapper {
    default IzletDetailResponse toResponse(Izlet izlet) {
        var termini = izlet.getTermini() == null
                ? List.<Termin>of()
                : izlet.getTermini().stream()
                .filter(t -> !t.isObrisan())
                .toList();

        return toSearchResponse(izlet, termini);
    }

    @Mapping(target = "organizatorId", source = "izlet.organizator.id")
    @Mapping(target = "termini", source = "odabraniTermini")
    IzletDetailResponse toSearchResponse(
            Izlet izlet,
            List<Termin> odabraniTermini);
}
