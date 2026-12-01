package com.example.grievance;

import com.example.grievance.dto.EarlyWarningResponse.Mode;
import com.example.grievance.entity.Complaint;
import com.example.grievance.entity.ComplaintCategory;
import com.example.grievance.entity.Department;
import com.example.grievance.entity.District;
import com.example.grievance.entity.User;
import com.example.grievance.entity.enums.RoleName;
import com.example.grievance.repository.ComplaintRepository;
import com.example.grievance.repository.RoleRepository;
import com.example.grievance.service.EarlyWarningService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.http.client.MockClientHttpResponse;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class GrievanceApplicationTests {
	@Autowired
	private EntityManager entityManager;
	@Autowired
	private RoleRepository roles;
	@Autowired
	private ComplaintRepository complaints;


	@Test
	void contextLoads() {
	}

	@Test
	@Transactional
	void earlyWarningsCountCompleteDaysAndKeepTheSubmissionCategory() {
		var citizen = new User();
		citizen.setFullName("Forecast Test Citizen");
		citizen.setEmail("forecast@example.test");
		citizen.setMobileNumber("9000010010");
		citizen.setPassword("unused-test-password");
		citizen.setRole(roles.findByName(RoleName.CITIZEN).orElseThrow());
		entityManager.persist(citizen);

		var department = new Department();
		department.setName("Forecast Test Department");
		entityManager.persist(department);

		var district = new District();
		district.setName("Forecast Test District");
		entityManager.persist(district);

		var submission = new ComplaintCategory();
		submission.setName("Forecast Test Submission");
		entityManager.persist(submission);
		var revised = new ComplaintCategory();
		revised.setName("Forecast Test Revision");
		entityManager.persist(revised);

		var today = LocalDate.now();
		var dates = new LocalDate[]{today.minusDays(28), today.minusDays(7), today.minusDays(3),
				today.minusDays(1), today};
		for (int index = 0; index < dates.length; index++) {
			var complaint = new Complaint();
			complaint.setComplaintNumber("FORECAST-TEST-" + index);
			complaint.setTitle("Forecast test");
			complaint.setDescription("Forecast test complaint");
			complaint.setCitizen(citizen);
			complaint.setDepartment(department);
			complaint.setDistrict(district);
			complaint.setCategory(index == 0 ? submission : revised);
			complaint.setSubmissionCategory(index == 0 ? null : submission);
			entityManager.persist(complaint);
			entityManager.createQuery("UPDATE Complaint c SET c.createdAt = :at WHERE c.id = :id")
					.setParameter("at", dates[index].atStartOfDay())
					.setParameter("id", complaint.getId())
					.executeUpdate();
		}

		var unavailableClient = RestClient.builder().requestInterceptor((request, body, execution) ->
				new MockClientHttpResponse(new byte[0], HttpStatus.SERVICE_UNAVAILABLE));
		var service = new EarlyWarningService(complaints, unavailableClient, "http://ml-service:5000");
		var warnings = service.getWarnings();

		assertThat(warnings.mode()).isEqualTo(Mode.RECENT_SPIKE);
		assertThat(warnings.groupsEvaluated()).isEqualTo(1);
		assertThat(warnings.alerts()).singleElement().satisfies(alert -> {
			assertThat(alert.categoryId()).isEqualTo(submission.getId());
			assertThat(alert.recentReports()).isEqualTo(3);
			assertThat(alert.surgeThreshold()).isEqualTo(3);
			assertThat(alert.modelScore()).isNull();
		});
		assertThat(service.exportDailyCounts().lines().count()).isEqualTo(5);

		var modelClient = RestClient.builder().requestInterceptor((request, body, execution) -> {
			assertThat(request.getURI().getPath()).isEqualTo("/early-warning/predict");
			assertThat(new String(body, StandardCharsets.UTF_8)).isEqualTo("{\"weeklyCounts\":[[1,0,0,3]]}");
			var response = new MockClientHttpResponse("{\"scores\":[0.81]}".getBytes(StandardCharsets.UTF_8), HttpStatus.OK);
			response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
			return response;
		});
		var forecast = new EarlyWarningService(complaints, modelClient, "http://ml-service:5000").getWarnings();
		assertThat(forecast.mode()).isEqualTo(Mode.XGBOOST);
		assertThat(forecast.forecastThrough()).isEqualTo(today.plusDays(6));
		assertThat(forecast.alerts()).singleElement().satisfies(alert -> {
			assertThat(alert.modelScore()).isEqualTo(0.81);
			assertThat(alert.baseline()).isEqualTo(1.0);
		});
	}

}
