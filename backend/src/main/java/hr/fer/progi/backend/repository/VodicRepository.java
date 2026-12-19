package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;
import hr.fer.progi.backend.enums.Uloga;
import hr.fer.progi.backend.model.Korisnik;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VodicRepository extends JpaRepository<Korisnik, Long> {
    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.VodicStatistikaResponse(
                v.ime,
                v.prezime,
                AVG(rv.ocjena),
                CAST((SELECT COUNT(t)
                      FROM Termin t
                      WHERE v MEMBER OF t.vodici
                        AND EXISTS (
                            SELECT r
                            FROM Rezervacija r
                            WHERE r.termin = t
                              AND r.status = 'REALIZIRANO'
                        )
                     ) AS INTEGER)
            )
            FROM Korisnik v
            JOIN RecenzijaVodica rv ON rv.vodic = v
            WHERE v = :vodic
              AND hr.fer.progi.backend.enums.Uloga.VODIC MEMBER OF v.uloge
            GROUP BY v.id, v.ime, v.prezime
            """)
    VodicStatistikaResponse dohvatiStatistikuVodica(@Param("vodic") Korisnik vodic);

    @Query("""
            SELECT new hr.fer.progi.backend.dto.response.VodicStatistikaResponse(
                v.ime,
                v.prezime,
                AVG(rv.ocjena),
                CAST((SELECT COUNT(t)
                      FROM Termin t
                      WHERE v MEMBER OF t.vodici
                        AND EXISTS (
                            SELECT r
                            FROM Rezervacija r
                            WHERE r.termin = t
                              AND r.status = 'REALIZIRANO'
                        )
                     ) AS INTEGER)
            )
            FROM Korisnik v
            JOIN RecenzijaVodica rv ON rv.vodic = v
            WHERE hr.fer.progi.backend.enums.Uloga.VODIC MEMBER OF v.uloge
            GROUP BY v.id, v.ime, v.prezime
            ORDER BY AVG(rv.ocjena) DESC
            """)
    List<VodicStatistikaResponse> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno();

    List<Korisnik> findAllByUlogeContaining(Uloga uloga);
}
