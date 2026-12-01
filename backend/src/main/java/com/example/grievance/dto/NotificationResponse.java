package com.example.grievance.dto;

import com.example.grievance.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(Long id, String title, String message, boolean isRead, LocalDateTime createdAt) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}
