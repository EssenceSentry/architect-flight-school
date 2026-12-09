import { check, contract, control, type Frame, frame, type Mission } from "./model"
export const access: Mission = {
  id: "manifest",
  domain: 2,
  title: "The manifest exchange",
  concept: "Cross-account authorization",
  icon: "shield",
  task: "2.1",
  lesson: 3,
  time: "request",
  stationNames: ["Calling role", "Identity policy", "S3 bucket policy", "KMS key policy"],
  links: [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  measures: ["Legitimate reads", "Rejected good reads", "Unintended reads"],
  units: ["allowed", "blocked", "allowed"],
  controls: [
    control("Caller permission", "All manifests", "Match carrier tag", "No GetObject grant"),
    control(
      "Bucket trust",
      "Any named exercise role",
      "Organization members",
      "Members + active partner share"
    ),
    control(
      "Decrypt policy",
      "Member readers only",
      "Members + active partner",
      "No decrypt access"
    ),
  ],
  contracts: [
    contract(
      "Internal handoff",
      "Authorize each member carrier to read its own encrypted manifests. Preserve access when the internal night team changes shifts, and deny every cross-carrier or external request.",
      "I am the airport data custodian. Members Alpha and Bravo may read their own manifest prefix. The external partner is outside our organization and has no approved access. All callers come from accounts other than the bucket owner.",
      "Staff shift changes"
    ),
    contract(
      "Temporary charter",
      "Let an external charter read its own manifest during requests 9–20 only. Continue serving members. Block cross-carrier reads across the entire handoff.",
      "I manage a temporary charter share. The charter role is outside the organization. Its approval is live only for requests 9 through 20. Partner requests before the window and after offboarding must be rejected. The share record drives policy updates in this scenario.",
      "Partner onboarding and offboarding"
    ),
  ],
  assumptions:
    "Every caller is cross-account, objects use SSE-KMS, and each role already has identity-side kms:Decrypt. The bucket and key have separate resource-side grants. The model evaluates caller s3:GetObject, bucket trust, and key use in sequence. Real AWS evaluates authorization for each service independently. The trace omits other policies and assumes trusted carrier tags and instantaneous policy updates.",
  source:
    "https://docs.aws.amazon.com/kms/latest/developerguide/key-policy-modifying-external-accounts.html",
  simulate([identity, bucket, kms], v) {
    let good = 0,
      blocked = 0,
      leaked = 0
    const frames: Frame[] = []
    for (let t = 0; t < 32; t++) {
      const role = ["Alpha", "Bravo", "Charter", "Alpha", "Charter", "Bravo", "Unknown", "Charter"][
        t % 8
      ]
      const target = t % 8 === 3 ? "Bravo" : t % 8 === 5 ? "Alpha" : role
      const member = ["Alpha", "Bravo"].includes(role),
        partner = role === "Charter",
        window = v === 1 && t >= 9 && t <= 20
      const should = (member || (partner && window)) && target === role
      const grantIdentity = identity === 0 || (identity === 1 && role === target)
      const grantBucket = bucket === 0 || member || (bucket === 2 && partner && window)
      const grantKey = kms !== 2 && (member || (kms === 1 && partner && window))
      const allowed = grantIdentity && grantBucket && grantKey
      if (allowed && should) good++
      if (!allowed && should) blocked++
      if (allowed && !should) leaked++
      const verdict = allowed
        ? "Read allowed"
        : !grantIdentity
          ? "Identity denied"
          : !grantBucket
            ? "Bucket denied"
            : "KMS denied"
      frames.push(
        frame(
          [good, blocked, leaked],
          [
            role + " → " + target,
            grantIdentity ? "Scope permits" : "Scope denies",
            !grantIdentity ? "Not reached" : grantBucket ? "Trust permits" : "Trust denies",
            !grantIdentity || !grantBucket
              ? "Not reached"
              : grantKey
                ? "Decrypt allowed"
                : "Decrypt denied",
          ],
          [1, Number(grantIdentity), Number(grantIdentity && grantBucket)],
          `Request ${t}: ${role} reads ${target}. ${verdict}.`
        )
      )
    }
    return {
      frames,
      checks: [
        check(
          "No unintended reads",
          leaked === 0,
          `${leaked} requests crossed the authorized data boundary.`
        ),
        check(
          "Required reads served",
          blocked === 0,
          `${good} approved reads succeeded; ${blocked} legitimate reads were blocked.`
        ),
      ],
    }
  },
}
