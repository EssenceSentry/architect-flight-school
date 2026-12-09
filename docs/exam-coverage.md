# SAP-C03 coverage

The 627-lesson path was compared with the December 9, 2026 AWS guide. The skill table identifies required lessons that teach the source material. The service table identifies a required design decision where each named service or feature is a correct answer with an explanation. The guide describes its service list as non-exhaustive. These mappings track the published scope and do not predict a score.

## Numbered skills

| Skill | Required field lessons |
| --- | --- |
| [Domain 1](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html) | |
| 1.1.1 | 8. Choose the delivery contract first · 9. Replayable stream with idempotent consumers |
| 1.1.2 | 13. Externalize state from request handlers |
| 1.1.3 | 16. Replayable streaming pipeline |
| 1.1.4 | 21. Durable workflow owner |
| 1.1.5 | 24. Classic cross-account send · 25. Classic filtering and fan-out |
| 1.1.6 | 28. Orchestrator vs capacity |
| 1.1.7 | 33. Service network choice across VPCs |
| 1.1.8 | 37. Digest releases and safe cleanup |
| 1.1.9 | 57. Lambda and queue scaling choices |
| 1.1.10 | 61. Protocol and contract selection |
| 1.1.11 | 65. Edge logic selection |
| 1.1.12 | 68. Keep WebSocket state external |
| 1.1.13 | 70. Scope every tenant read · 71. Separate tenant keys from authorization |
| 1.2.1 | 76. Scope access at the application boundary · 77. Cross-Region policy alignment |
| 1.2.2 | 80. Constrain tool access |
| 1.2.3 | 83. Inference mode selection |
| 1.2.4 | 95. Parse and Filter Retrieval · 96. Managed Versus Customer-Controlled Knowledge Base |
| 1.3.1 | 104. Survive a physical site outage · 105. Diversify paths and validate both performance and security |
| 1.3.2 | 109. Copy job versus file protocol |
| 1.3.3 | 114. Wrap at boundary |
| 1.3.4 | 119. Forward DNS in the right direction |
| 1.3.5 | 122. Place infrastructure where the constraint lives |
| 1.4.1 | 131. Direct vs transitive private connectivity |
| 1.4.2 | 135. Allocate address space for growth |
| 1.4.3 | 142. Choose the right control layer for HTTP and packet filtering · 143. Place each control where it can enforce policy |
| 1.4.4 | 148. IPv6 Separate Forwarding Path |
| 1.4.5 | 151. Choose DNS routing or static entry |
| 1.5.1 | 157. Open data table contract on S3 |
| 1.5.2 | 161. Kafka to MSK or Redshift |
| 1.5.3 | 166. Choose storage by access semantics · 167. Access Pattern First |
| 1.5.4 | 173. Choose the right HA tier · 174. Pick the right global failover pattern |
| 1.5.5 | 178. Storage interface and workload fit |
| 1.5.6 | 183. Cache choice and safe key design |
| 1.5.7 | 187. Governed sharing vs controlled collaboration |
| [Domain 2](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html) | |
| 2.1.1 | 192. Workforce federation roles · 193. OIDC trust controls |
| 2.1.2 | 198. Separate user and pod identities |
| 2.1.3 | 203. Cross-account delegated access controls · 204. ABAC tag protection |
| 2.1.4 | 214. Build the data perimeter · 215. Verify private app access |
| 2.1.5 | 219. External Workload Sessions |
| 2.2.1 | 231. Rotate key material and control its use · 232. Rotate KMS Key Material Safely |
| 2.2.2 | 235. Map required TLS hops · 236. Enforce TLS 1.3 and backend identity |
| 2.2.3 | 240. Dedicated HSM boundary |
| 2.2.4 | 243. Separate signing from key establishment |
| 2.3.1 | 247. Landing zone account governance |
| 2.3.2 | 251. Centralize API and compliance evidence · 252. Bedrock evidence and logging destinations |
| 2.3.3 | 257. Transit Gateway sharing and control |
| 2.3.4 | 262. Set permissions ceilings |
| 2.3.5 | 265. Continuous drift detection |
| 2.3.6 | 268. Patch plan by asset type |
| 2.4.1 | 271. Data controls by objective |
| 2.4.2 | 274. Scope and recovery boundary |
| 2.4.3 | 278. Reconstruct Regulated Activity in AWS · 279. Reconstruct an approval decision |
| 2.4.4 | 282. Place data and constrain transfer paths |
| 2.4.5 | 286. Own-Control Evidence Collection |
| 2.4.6 | 289. Threat model and validation |
| 2.5.1 | 295. Bedrock content control points |
| 2.5.2 | 299. Separate identity and authority |
| 2.5.3 | 302. Human approval gate |
| [Domain 3](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html) | |
| 3.1.1 | 308. Baseline and serve the tail · 309. Commit on the durable floor · 310. Capacity versus billing coverage |
| 3.1.2 | 314. Standard vs Express choice · 316. Lambda Benchmarking Decisions · 317. Benchmark Lambda and Graviton on completed work |
| 3.1.3 | 320. Validate scaling candidates · 321. Protect baseline and overflow |
| 3.1.4 | 325. Choose the right Bedrock tier · 327. SageMaker hosting mode choice · 329. Bedrock prompt caching decisions · 330. Price repeated prompt prefixes |
| 3.2.1 | 348. Separate cache and origin roles · 349. Shield and failover decisions |
| 3.2.2 | 353. Count every billed boundary · 354. Preserve useful cross-AZ paths |
| 3.2.3 | 357. Scope and cost planning for replication · 360. Price global writes · 361. DynamoDB replica cost vs backup tradeoff |
| 3.2.4 | 364. Routed connectivity or private service access · 365. Centralized inspection cost tradeoff |
| 3.2.5 | 368. Keep the index local · 369. Route inference while keeping the surrounding stack in place |
| 3.3.1 | 373. Define billing keys first · 374. Activate and measure cost tags |
| 3.3.2 | 378. Choose the billing view for interactive analysis · 379. Use amortized effective cost |
| 3.3.3 | 383. Normalize tag values and enforce keys · 384. Detect tag drift |
| 3.3.4 | 387. Shared spend split · 388. Split parent cost safely · 390. Shared inference cost attribution |
| 3.3.5 | 393. Set an alert for the right question · 394. Contain spend at the right layer |
| 3.4.1 | 399. Tiering and recovery choices · 401. EFS cold-file tiering decisions |
| 3.4.2 | 404. Separate storage and performance sizing · 405. Provision only needed extras on gp3 |
| 3.4.3 | 409. Database Cost Commit Choices · 410. Calculate an Aurora pricing change · 412. Choose DynamoDB capacity mode |
| 3.4.4 | 416. Backup retention and copies · 417. Archive choice versus frequency |
| 3.4.5 | 421. Control telemetry cost upstream · 422. Retention and archive tiers |
| [Domain 4](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html) | |
| 4.1.1 | 426. Find a migration wave boundary · 427. Map workloads before waves |
| 4.1.2 | 430. Rehearse a server rehost · 431. AWS MGN Production Cutover and Rollback |
| 4.1.3 | 450. Keep changes during database migration · 451. Cutover and Replication Planning for Database Migration · 455. DataSync file migration sequencing |
| 4.1.4 | 458. Replatform with minimal compatibility changes · 459. Lambda fit for bounded handlers |
| 4.1.5 | 463. Incremental Route Strangler · 464. Event-Driven Serverless with Retries |
| 4.1.6 | 467. Inventory-first modernization · 468. Behavioral parity validation |
| 4.2.1 | 473. Recovery Objective Choice · 474. Recovery Architecture Selection |
| 4.2.2 | 477. Rehearse replicated server recovery · 478. Continuous replication cutover and failback |
| 4.2.3 | 482. Executable recovery planning |
| 4.2.4 | 495. Switch the writer safely · 496. Regional Failover and Write Promotion |
| 4.2.5 | 499. Time recovery at the user boundary · 500. Measure Recovery and Verify Return Path |
| 4.2.6 | 503. Recover the whole container workload · 504. Active-active recovery inputs |
| 4.3.1 | 509. Centralize backup policy · 510. Separate recovery permissions |
| 4.3.2 | 513. Customer-visible failover timing |
| 4.3.3 | 517. Zone health and failover · 518. Queue retry protection |
| 4.3.4 | 522. S3 Object Lock retention choice · 523. Recovery-point lock and restore readiness |
| 4.3.5 | 526. Set a fault experiment’s boundary · 527. Interpret the fault experiment |
| [Domain 5](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.html) | |
| 5.1.1 | 532. Synthesize and review changes |
| 5.1.2 | 537. Intercept a noncompliant deployment · 538. Lesson: Reconcile templates before deployment and after drift |
| 5.1.3 | 543. Keep credentials out of templates |
| 5.1.4 | 547. StackSet rollout controls |
| 5.2.1 | 551. Promote one tested revision |
| 5.2.2 | 555. Scan and Sign Release Gate |
| 5.2.3 | 559. Delegate least-privilege deployment |
| 5.2.4 | 562. Versioned AI evaluation baseline |
| 5.2.5 | 579. Traffic risk control choices |
| 5.3.1 | 584. Telemetry correlation basics |
| 5.3.2 | 588. Find the hidden container |
| 5.3.3 | 591. Cross-account log streaming to cheap archive |
| 5.3.4 | 594. Metric alarm handling |
| 5.3.5 | 597. Inference monitoring and agent behavior |
| 5.3.6 | 600. Scripted vs real-user monitoring |
| 5.3.7 | 604. SLO burn-rate alarm |
| 5.4.1 | 608. Plan peak and failover headroom |
| 5.4.2 | 611. Failure spread controls |
| 5.4.3 | 614. Demand-Signal Scaling Choices |
| 5.4.4 | 617. Match health signal to failure |
| 5.4.5 | 621. Incident Checklist Automation |

## In-scope services and features

The 105 entries follow the [AWS service list](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-in-scope-services.html).

| Service or feature | Required decision |
| --- | --- |
| Amazon AppFlow | 163. Import SaaS data or react to events? |
| Amazon Athena | 17. Query files or manage a Spark job? |
| Amazon EMR | 17. Query files or manage a Spark job? |
| Amazon Kinesis Data Streams | 162. Which stream contract is fixed? |
| Amazon Managed Streaming for Apache Kafka (Amazon MSK) | 162. Which stream contract is fixed? |
| Amazon OpenSearch Service | 168. Search results or management dashboards? |
| Amazon QuickSight | 168. Search results or management dashboards? |
| Amazon Redshift | 188. Share a result or build a warehouse? |
| AWS Clean Rooms | 188. Share a result or build a warehouse? |
| AWS Glue | 158. Catalog or govern the lake? |
| AWS Lake Formation | 158. Catalog or govern the lake? |
| Amazon EventBridge | 163. Import SaaS data or react to events? |
| Amazon MQ | 115. Preserve a protocol or a workflow? |
| Amazon SNS | 10. Fan out, then buffer |
| Amazon SQS | 10. Fan out, then buffer |
| AWS Step Functions | 115. Preserve a protocol or a workflow? |
| AWS Budgets | 395. Forecast overspend or investigate it? |
| AWS Cost and Usage Report | 380. Allocate charges from billing records |
| AWS Cost Categories | 380. Allocate charges from billing records |
| AWS Cost Explorer | 395. Forecast overspend or investigate it? |
| Reserved Instances | 311. Buy the right commitment |
| Savings Plans | 311. Buy the right commitment |
| Amazon EC2 | 29. Who operates the host? |
| AWS Application Auto Scaling | 58. Store keyed state or scale throughput? |
| AWS Elastic Beanstalk | 460. Replatform a web application |
| AWS Fargate | 29. Who operates the host? |
| AWS Lambda | 460. Replatform a web application |
| AWS Local Zones | 123. Put compute close to the workload |
| AWS Outposts | 123. Put compute close to the workload |
| Amazon ECR | 556. Store an image or inspect its risk? |
| Amazon ECS | 30. Choose the container control plane |
| Amazon EKS | 30. Choose the container control plane |
| Amazon Aurora | 175. Select the relational engine |
| Amazon DocumentDB | 169. Document queries or wide-column access? |
| Amazon DynamoDB | 58. Store keyed state or scale throughput? |
| Amazon ElastiCache | 184. Disposable cache or primary memory database? |
| Amazon Keyspaces | 169. Document queries or wide-column access? |
| Amazon MemoryDB | 184. Disposable cache or primary memory database? |
| Amazon Neptune | 170. Follow relationships or measure time? |
| Amazon RDS | 175. Select the relational engine |
| Amazon Timestream | 170. Follow relationships or measure time? |
| AWS CDK | 533. Write constructs, then inspect resource changes |
| AWS CloudFormation | 533. Write constructs, then inspect resource changes |
| AWS CodeBuild | 552. Store source or run builds? |
| AWS CodeCommit | 552. Store source or run builds? |
| AWS CodeDeploy | 580. Coordinate stages or shift traffic? |
| AWS CodePipeline | 580. Coordinate stages or shift traffic? |
| AWS Distro for OpenTelemetry | 585. Instrument a request across services |
| AWS X-Ray | 585. Instrument a request across services |
| Amazon Bedrock | 84. Managed foundation model or custom endpoint? |
| Amazon SageMaker AI | 84. Managed foundation model or custom endpoint? |
| Amazon CloudWatch | 253. Diagnose an error or audit a change? |
| AWS CloudTrail | 253. Diagnose an error or audit a change? |
| AWS Compute Optimizer | 322. Rightsize or request more quota? |
| AWS Config | 539. Detect configuration drift and remediate it |
| AWS Control Tower | 248. Build a governed account fleet |
| AWS Organizations | 248. Build a governed account fleet |
| AWS Resilience Hub | 528. Assess a workload, then test a fault |
| AWS Resource Access Manager (AWS RAM) | 258. Share an existing network resource |
| Service Quotas | 322. Rightsize or request more quota? |
| AWS Systems Manager | 539. Detect configuration drift and remediate it |
| AWS Transform MGN (previously known as AWS Application Migration Service) | 432. Move servers or modernize a portfolio? |
| AWS Data Transfer Terminal | 110. Move a large dataset into AWS |
| AWS DMS | 452. Convert database objects or move rows? |
| AWS DataSync | 110. Move a large dataset into AWS |
| AWS SCT | 452. Convert database objects or move rows? |
| AWS Storage Gateway | 111. Mount a file share or accept SFTP? |
| AWS Transfer Family | 111. Mount a file share or accept SFTP? |
| AWS Transform | 432. Move servers or modernize a portfolio? |
| Amazon API Gateway | 34. Expose an API or connect internal services? |
| Amazon CloudFront | 152. Cache content or route new TCP connections? |
| Amazon Route 53 | 62. Resolve the name or distribute its connections? |
| Amazon VPC | 144. Place the network and its inspection points |
| Amazon VPC Lattice | 34. Expose an API or connect internal services? |
| AWS Cloud WAN | 132. Connect a whole network or expose one service? |
| AWS Direct Connect | 106. Dedicated path or encrypted tunnel? |
| AWS Global Accelerator | 152. Cache content or route new TCP connections? |
| AWS Network Firewall | 144. Place the network and its inspection points |
| AWS PrivateLink | 132. Connect a whole network or expose one service? |
| AWS Transit Gateway | 258. Share an existing network resource |
| AWS VPN | 106. Dedicated path or encrypted tunnel? |
| Elastic Load Balancing (ELB) | 62. Resolve the name or distribute its connections? |
| Amazon Cognito | 199. Authenticate a user, then authorize an action |
| Amazon GuardDuty | 254. Find a threat or centralize security data? |
| Amazon Inspector | 556. Store an image or inspect its risk? |
| Amazon Security Lake | 254. Find a threat or centralize security data? |
| Amazon Verified Permissions | 199. Authenticate a user, then authorize an action |
| AWS Certificate Manager (ACM) | 237. Obtain a certificate or administer an HSM? |
| AWS CloudHSM | 237. Obtain a certificate or administer an HSM? |
| AWS Directory Service | 194. Windows directory or AWS permission policy? |
| IAM | 194. Windows directory or AWS permission policy? |
| AWS KMS | 544. Protect a key or rotate a database password? |
| AWS Secrets Manager | 544. Protect a key or rotate a database password? |
| AWS Security Hub | 216. Verify a user’s device or aggregate findings? |
| AWS Shield | 145. Protect a public application at the right layer |
| AWS Verified Access | 216. Verify a user’s device or aggregate findings? |
| AWS WAF | 145. Protect a public application at the right layer |
| Amazon Data Lifecycle Manager | 418. Manage snapshot lifecycle or govern diverse backups? |
| Amazon EBS | 179. Mount the right storage interface |
| Amazon EFS | 179. Mount the right storage interface |
| Amazon FSx | 180. Keep Windows files or immutable objects? |
| Amazon S3 | 180. Keep Windows files or immutable objects? |
| AWS Backup | 418. Manage snapshot lifecycle or govern diverse backups? |
| AWS Elastic Disaster Recovery | 479. Recover replicated servers after an outage |
| AWS Fault Injection Service | 528. Assess a workload, then test a fault |
