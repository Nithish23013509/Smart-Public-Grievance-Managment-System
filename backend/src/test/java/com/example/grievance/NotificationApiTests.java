package com.example.grievance;

import com.example.grievance.entity.Notification;
import com.example.grievance.entity.User;
import com.example.grievance.repository.UserRepository;
import com.example.grievance.security.CustomUserDetails;
import com.example.grievance.security.JwtService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class NotificationApiTests {
    private static final String NOTIFICATIONS = "/api/notifications";
    private static final LocalDateTime FIRST_NOTIFICATION = LocalDateTime.of(2026, 6, 1, 9, 0);

    @Autowired
    private MockMvc mvc;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private UserRepository users;

    @Autowired
    private JwtService jwt;

    @Test
    void returnsOnlyTheAuthenticatedUsersNotificationsAndKeepsReadUpdatesIdempotent() throws Exception {
        var citizen = users.findByEmail("citizen@test.com").orElseThrow();
        var officer = users.findByEmail("officer@test.com").orElseThrow();
        var citizenToken = bearerToken(citizen);
        var officerToken = bearerToken(officer);
        var older = addNotification(citizen, "Complaint submitted", FIRST_NOTIFICATION);
        var latest = addNotification(citizen, "Complaint assigned", FIRST_NOTIFICATION.plusDays(1));
        var other = addNotification(officer, "New complaint", FIRST_NOTIFICATION.plusDays(2));
        entityManager.clear();

        mvc.perform(get(NOTIFICATIONS).param("page", "0").param("size", "1")
                        .header(HttpHeaders.AUTHORIZATION, citizenToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalElements").value(2))
                .andExpect(jsonPath("$.data.content.length()").value(1))
                .andExpect(jsonPath("$.data.content[0].id").value(latest.intValue()))
                .andExpect(jsonPath("$.data.content[0].title").value("Complaint assigned"))
                .andExpect(jsonPath("$.data.content[0].message").value("Complaint notification for this account."))
                .andExpect(jsonPath("$.data.content[0].isRead").value(false))
                .andExpect(jsonPath("$.data.content[0].createdAt").isString())
                .andExpect(jsonPath("$.data.content[0].user").doesNotExist());

        mvc.perform(get(NOTIFICATIONS).param("page", "1").param("size", "1")
                        .header(HttpHeaders.AUTHORIZATION, citizenToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].id").value(older.intValue()));

        mvc.perform(get(NOTIFICATIONS + "/unread-count").header(HttpHeaders.AUTHORIZATION, citizenToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(2));

        mvc.perform(put(NOTIFICATIONS + "/{id}/read", other).header(HttpHeaders.AUTHORIZATION, citizenToken))
                .andExpect(status().isNotFound());

        for (int attempt = 0; attempt < 2; attempt++) {
            mvc.perform(put(NOTIFICATIONS + "/{id}/read", latest).header(HttpHeaders.AUTHORIZATION, citizenToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.id").value(latest.intValue()))
                    .andExpect(jsonPath("$.data.isRead").value(true));
        }

        mvc.perform(get(NOTIFICATIONS + "/unread-count").header(HttpHeaders.AUTHORIZATION, citizenToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(1));
        mvc.perform(get(NOTIFICATIONS + "/unread-count").header(HttpHeaders.AUTHORIZATION, officerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").value(1));
    }

    @Test
    void rejectsUnauthenticatedRequests() throws Exception {
        ResultMatcher authenticationRequired = result -> assertThat(result.getResponse().getStatus()).isIn(401, 403);
        mvc.perform(get(NOTIFICATIONS)).andExpect(authenticationRequired);
        mvc.perform(get(NOTIFICATIONS + "/unread-count")).andExpect(authenticationRequired);
        mvc.perform(put(NOTIFICATIONS + "/{id}/read", 1)).andExpect(authenticationRequired);
    }

    private Long addNotification(User user, String title, LocalDateTime createdAt) {
        var notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage("Complaint notification for this account.");
        entityManager.persist(notification);
        entityManager.createQuery("UPDATE Notification n SET n.createdAt = :date WHERE n.id = :id")
                .setParameter("date", createdAt)
                .setParameter("id", notification.getId())
                .executeUpdate();
        return notification.getId();
    }

    private String bearerToken(User user) {
        var principal = CustomUserDetails.build(user);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
        return "Bearer " + jwt.generateToken(authentication);
    }
}
