package org.bihealth.mi.risk_assessment_api.exception;

import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.OptimisticLockException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.crossstore.ChangeSetPersister;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/**
 * A centralized exception handler for the entire application.
 * This class uses @ControllerAdvice to intercept exceptions thrown from any controller
 * and formats them into a consistent, user-friendly HTTP response.
 */
@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /**
     * Handles validation exceptions triggered by @Validated on request DTOs.
     * Returns a 400 Bad Request with a map of field names to error messages.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        return ResponseEntity.badRequest().body(errors);
    }

    /**
     * Handles actions that the current state of a record does not allow, e.g.
     * deleting a configuration that assessments use. Returns 409 Conflict.
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleIllegalStateException(IllegalStateException ex) {
        return errorResponse(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * Handles refused actions that the client explains in the language of the user.
     */
    @ExceptionHandler(RefusedActionException.class)
    public ResponseEntity<Map<String, String>> handleRefusedAction(RefusedActionException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "code", ex.getCode(),
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgumentException(IllegalArgumentException ex) {
        return errorResponse(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<Map<String, String>> handleSecurityException(SecurityException ex) {
        return errorResponse(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /**
     * Handles changes that are based on an outdated version of a record. The client
     * recognizes the code and lets the user compare both versions. The other two
     * exceptions occur if the record is changed while the request is processed.
     */
    @ExceptionHandler({
            StaleVersionException.class,
            OptimisticLockException.class,
            OptimisticLockingFailureException.class
    })
    public ResponseEntity<Map<String, String>> handleStaleVersion() {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "code", "STALE_VERSION",
                "message", StaleVersionException.MESSAGE
        ));
    }

    /**
     * Handles EntityNotFoundException, the standard JPA exception when a
     * record is missing. Returns 404 Not Found.
     */
    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleEntityNotFound(EntityNotFoundException ex) {
        return errorResponse(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    /**
     * Handles exceptions for when a requested entity is not found (Spring Data).
     */
    @ExceptionHandler(ChangeSetPersister.NotFoundException.class)
    public ResponseEntity<Map<String, String>> handleNotFoundException(ChangeSetPersister.NotFoundException ex) {
        return errorResponse(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        log.error("Database constraint violated", ex);
        return errorResponse(HttpStatus.CONFLICT, "The data could not be saved because they conflict with existing records.");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleMethodArgumentTypeMismatchException(MethodArgumentTypeMismatchException ex) {
        return errorResponse(HttpStatus.BAD_REQUEST, "Failed to convert path variable: " + ex.getMessage());
    }

    /**
     * Handles request bodies that are no valid JSON or contain unknown values, e.g.
     * a release model that does not exist.
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleUnreadableRequest(HttpMessageNotReadableException ex) {
        return errorResponse(HttpStatus.BAD_REQUEST, "The request contains invalid or unreadable values.");
    }

    /**
     * Keeps the status that a controller selected. Without this handler the generic
     * one below would turn it into 500.
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleResponseStatusException(ResponseStatusException ex) {
        return errorResponse(ex.getStatusCode(), ex.getReason());
    }

    /**
     * Handles all other exceptions. The log contains the full exception. The client
     * receives a general message, because the original one may contain internal
     * details.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleAllExceptions(Exception ex) {
        log.error("Unhandled exception", ex);
        return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred. Please try again or contact support if the problem persists.");
    }

    private ResponseEntity<Map<String, String>> errorResponse(HttpStatusCode status, String message) {
        // Exceptions may have no message, which Map.of would reject.
        return ResponseEntity.status(status).body(Map.of("message", Objects.toString(message, "")));
    }
}
