package hr.fer.progi.backend.repository;

import hr.fer.progi.backend.model.Korisnik;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;
import java.util.Set;

@Repository
public interface KorisnikRepository extends JpaRepository<Korisnik, Long> {
    Optional<Korisnik> findBySub(String sub);


    Set<Korisnik> findAllByIdIn(Collection<Long> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT k FROM Korisnik k WHERE k.id IN :ids ORDER BY k.id")
    Set<Korisnik> findVodiciForUpdate(Collection<Long> ids);
}
