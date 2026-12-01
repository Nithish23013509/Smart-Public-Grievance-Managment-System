package com.example.grievance.controller;

import com.example.grievance.dto.ApiResponse;
import com.example.grievance.dto.NotificationResponse;
import com.example.grievance.security.CustomUserDetails;
import com.example.grievance.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notifications;

    @GetMapping
    public ApiResponse<Page<NotificationResponse>> getNotifications(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PageableDefault(size = 15) Pageable pageable) {
        var page = PageRequest.of(pageable.getPageNumber(), Math.min(50, pageable.getPageSize()));
        return ApiResponse.success(notifications.getNotifications(currentUser.getId(), page));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Long> getUnreadCount(@AuthenticationPrincipal CustomUserDetails currentUser) {
        return ApiResponse.success(notifications.getUnreadCount(currentUser.getId()));
    }

    @PutMapping("/{id}/read")
    public ApiResponse<NotificationResponse> markAsRead(
            @PathVariable Long id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ApiResponse.success(notifications.markAsRead(currentUser.getId(), id));
    }
}
