class AppError(Exception):
    def __init__(self, message: str, code: str = "APP_ERROR", status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


class AuthenticationError(AppError):
    def __init__(self, message: str = "Invalid credentials"):
        super().__init__(message=message, code="AUTH_FAILED", status_code=401)


class PermissionDeniedError(AppError):
    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(message=message, code="FORBIDDEN", status_code=403)


class NotFoundError(AppError):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message=message, code="NOT_FOUND", status_code=404)


class ConflictError(AppError):
    def __init__(self, message: str = "Conflict with current state"):
        super().__init__(message=message, code="CONFLICT", status_code=409)


class BusinessRuleError(AppError):
    def __init__(self, message: str):
        super().__init__(message=message, code="BUSINESS_RULE_VIOLATION", status_code=422)