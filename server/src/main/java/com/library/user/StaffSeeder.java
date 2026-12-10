package com.library.user;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class StaffSeeder implements CommandLineRunner {

	private final StaffUserRepository staffUserRepository;
	private final PasswordEncoder passwordEncoder;
	private final String username;
	private final String password;
	private final String fullName;

	public StaffSeeder(
			StaffUserRepository staffUserRepository,
			PasswordEncoder passwordEncoder,
			@Value("${app.staff.username}") String username,
			@Value("${app.staff.password}") String password,
			@Value("${app.staff.full-name}") String fullName) {
		this.staffUserRepository = staffUserRepository;
		this.passwordEncoder = passwordEncoder;
		this.username = username;
		this.password = password;
		this.fullName = fullName;
	}

	@Override
	public void run(String... args) {
		if (staffUserRepository.findByUsername(username).isPresent()) {
			return;
		}
		StaffUser staff = new StaffUser();
		staff.setUsername(username);
		staff.setPasswordHash(passwordEncoder.encode(password));
		staff.setFullName(fullName);
		staffUserRepository.save(staff);
	}

}
