package com.library.user;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

	private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

	private final byte[] secret;
	private final long lifetimeSeconds;

	public JwtService(
			@Value("${app.jwt.secret}") String secret,
			@Value("${app.jwt.hours:12}") long hours) {
		this.secret = secret.getBytes(StandardCharsets.UTF_8);
		this.lifetimeSeconds = hours * 60 * 60;
	}

	public String createToken(String username) {
		String header = encode(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
		long expiresAt = Instant.now().getEpochSecond() + lifetimeSeconds;
		String payloadJson = "{\"sub\":\"" + username + "\",\"exp\":" + expiresAt + "}";
		String payload = encode(payloadJson.getBytes(StandardCharsets.UTF_8));
		String content = header + "." + payload;
		return content + "." + sign(content);
	}

	public Optional<String> readUsername(String token) {
		try {
			String[] parts = token.split("\\.");
			if (parts.length != 3) {
				return Optional.empty();
			}
			String content = parts[0] + "." + parts[1];
			byte[] expected = sign(content).getBytes(StandardCharsets.UTF_8);
			byte[] actual = parts[2].getBytes(StandardCharsets.UTF_8);
			if (!MessageDigest.isEqual(expected, actual)) {
				return Optional.empty();
			}
			String json = new String(decode(parts[1]), StandardCharsets.UTF_8);
			return readSubject(json);
		} catch (RuntimeException exception) {
			return Optional.empty();
		}
	}

	private Optional<String> readSubject(String json) {
		String subjectMarker = "\"sub\":\"";
		int subjectStart = json.indexOf(subjectMarker);
		if (subjectStart < 0) {
			return Optional.empty();
		}
		subjectStart += subjectMarker.length();
		int subjectEnd = json.indexOf('"', subjectStart);
		if (subjectEnd < 0) {
			return Optional.empty();
		}
		String expiryMarker = "\"exp\":";
		int expiryStart = json.indexOf(expiryMarker);
		if (expiryStart < 0) {
			return Optional.empty();
		}
		String expiryText = json.substring(expiryStart + expiryMarker.length()).replaceAll("[^0-9]", "");
		if (expiryText.isEmpty()) {
			return Optional.empty();
		}
		long expiresAt = Long.parseLong(expiryText);
		if (Instant.now().getEpochSecond() >= expiresAt) {
			return Optional.empty();
		}
		return Optional.of(json.substring(subjectStart, subjectEnd));
	}

	private String sign(String content) {
		try {
			Mac mac = Mac.getInstance("HmacSHA256");
			mac.init(new SecretKeySpec(secret, "HmacSHA256"));
			return encode(mac.doFinal(content.getBytes(StandardCharsets.UTF_8)));
		} catch (Exception exception) {
			throw new IllegalStateException("Could not sign the login token", exception);
		}
	}

	private String encode(byte[] value) {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
	}

	private byte[] decode(String value) {
		return Base64.getUrlDecoder().decode(value);
	}

}
