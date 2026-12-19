package hr.fer.progi.backend.mapper;

import hr.fer.progi.backend.dto.response.VodicResponse;
import hr.fer.progi.backend.model.Korisnik;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface VodicMapper {
    VodicResponse toResponse(Korisnik vodic);
}
