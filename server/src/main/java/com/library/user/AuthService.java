package com.library.user;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.library.common.ApiException;

@Service
public class AuthService {

	private final StaffUserRepository staffUserRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthService(StaffUserRepository staffUserRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
		this.staffUserRepository = staffUserRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	public LoginResponse login(LoginRequest request) {
		StaffUser staff = staffUserRepository.findByUsername(request.getUsername())
				.filter(user -> passwordEncoder.matches(request.getPassword(), user.getPasswordHash()))
				.orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));
		return new LoginResponse(jwtService.createToken(staff.getUsername()), staff.getUsername());
	}

}
