# SAP-C03 coverage

The 671-lesson path was compared with the December 9, 2026 AWS guide. The skill table identifies required lessons that teach the source material. The service table identifies a required design decision where each named service or feature is a correct answer with an explanation. The guide describes its service list as non-exhaustive. These mappings track the published scope and do not predict a score.

## Numbered skills

| Skill | Required field lessons |
| --- | --- |
| [Domain 1](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain1.html) | |
| 1.1.1 | 8. Choose the delivery contract first · 9. Replayable stream with idempotent consumers |
| 1.1.2 | 14. Externalize state from request handlers |
| 1.1.3 | 18. Replayable streaming pipeline |
| 1.1.4 | 25. Durable workflow owner |
| 1.1.5 | 28. Classic cross-account send · 29. Classic filtering and fan-out |
| 1.1.6 | 32. Orchestrator vs capacity |
| 1.1.7 | 37. Service network choice across VPCs |
| 1.1.8 | 41. Digest releases and safe cleanup |
| 1.1.9 | 61. Lambda and queue scaling choices |
| 1.1.10 | 66. Protocol and contract selection |
| 1.1.11 | 71. Edge logic selection |
| 1.1.12 | 74. Keep WebSocket state external |
| 1.1.13 | 76. Scope every tenant read · 77. Separate tenant keys from authorization |
| 1.2.1 | 82. Scope access at the application boundary · 83. Cross-Region policy alignment |
| 1.2.2 | 86. Constrain tool access |
| 1.2.3 | 89. Inference mode selection |
| 1.2.4 | 102. Parse and Filter Retrieval · 103. Managed Versus Customer-Controlled Knowledge Base |
| 1.3.1 | 111. Survive a physical site outage · 112. Diversify paths and validate both performance and security |
| 1.3.2 | 116. Copy job versus file protocol |
| 1.3.3 | 121. Wrap at boundary |
| 1.3.4 | 128. Forward DNS in the right direction |
| 1.3.5 | 131. Place infrastructure where the constraint lives |
| 1.4.1 | 140. Direct vs transitive private connectivity |
| 1.4.2 | 145. Allocate address space for growth |
| 1.4.3 | 152. Choose the right control layer for HTTP and packet filtering · 153. Place each control where it can enforce policy |
| 1.4.4 | 159. IPv6 Separate Forwarding Path |
| 1.4.5 | 162. Choose DNS routing or static entry |
| 1.5.1 | 168. Open data table contract on S3 |
| 1.5.2 | 172. Kafka to MSK or Redshift |
| 1.5.3 | 177. Choose storage by access semantics · 178. Access Pattern First |
| 1.5.4 | 185. Choose the right HA tier · 186. Pick the right global failover pattern |
| 1.5.5 | 190. Storage interface and workload fit |
| 1.5.6 | 195. Cache choice and safe key design |
| 1.5.7 | 199. Governed sharing vs controlled collaboration |
| [Domain 2](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain2.html) | |
| 2.1.1 | 204. Workforce federation roles · 205. OIDC trust controls |
| 2.1.2 | 211. Separate user and pod identities |
| 2.1.3 | 216. Cross-account delegated access controls · 217. ABAC tag protection |
| 2.1.4 | 229. Build the data perimeter · 230. Verify private app access |
| 2.1.5 | 234. External Workload Sessions |
| 2.2.1 | 246. Rotate key material and control its use · 247. Rotate KMS Key Material Safely |
| 2.2.2 | 250. Map required TLS hops · 251. Enforce TLS 1.3 and backend identity |
| 2.2.3 | 256. Dedicated HSM boundary |
| 2.2.4 | 260. Separate signing from key establishment |
| 2.3.1 | 264. Landing zone account governance |
| 2.3.2 | 268. Centralize API and compliance evidence · 269. Bedrock evidence and logging destinations |
| 2.3.3 | 274. Transit Gateway sharing and control |
| 2.3.4 | 280. Set permissions ceilings |
| 2.3.5 | 283. Continuous drift detection |
| 2.3.6 | 286. Patch plan by asset type |
| 2.4.1 | 289. Data controls by objective |
| 2.4.2 | 292. Scope and recovery boundary |
| 2.4.3 | 296. Reconstruct Regulated Activity in AWS · 297. Reconstruct an approval decision |
| 2.4.4 | 302. Place data and constrain transfer paths |
| 2.4.5 | 306. Own-Control Evidence Collection |
| 2.4.6 | 309. Threat model and validation |
| 2.5.1 | 315. Bedrock content control points |
| 2.5.2 | 319. Separate identity and authority |
| 2.5.3 | 322. Human approval gate |
| [Domain 3](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain3.html) | |
| 3.1.1 | 329. Baseline and serve the tail · 330. Commit on the durable floor · 331. Capacity versus billing coverage |
| 3.1.2 | 336. Standard vs Express choice · 338. Lambda Benchmarking Decisions · 339. Benchmark Lambda and Graviton on completed work |
| 3.1.3 | 343. Validate scaling candidates · 344. Protect baseline and overflow |
| 3.1.4 | 348. Choose the right Bedrock tier · 350. SageMaker hosting mode choice · 352. Bedrock prompt caching decisions · 353. Price repeated prompt prefixes |
| 3.2.1 | 371. Separate cache and origin roles · 372. Shield and failover decisions |
| 3.2.2 | 377. Count every billed boundary · 378. Preserve useful cross-AZ paths |
| 3.2.3 | 381. Scope and cost planning for replication · 386. Price global writes · 387. DynamoDB replica cost vs backup tradeoff |
| 3.2.4 | 390. Routed connectivity or private service access · 391. Centralized inspection cost tradeoff |
| 3.2.5 | 394. Keep the index local · 395. Route inference while keeping the surrounding stack in place |
| 3.3.1 | 399. Define billing keys first · 400. Activate and measure cost tags |
| 3.3.2 | 404. Choose the billing view for interactive analysis · 405. Use amortized effective cost |
| 3.3.3 | 409. Normalize tag values and enforce keys · 410. Detect tag drift |
| 3.3.4 | 414. Shared spend split · 415. Split parent cost safely · 417. Shared inference cost attribution |
| 3.3.5 | 420. Set an alert for the right question · 421. Contain spend at the right layer |
| 3.4.1 | 426. Tiering and recovery choices · 428. EFS cold-file tiering decisions |
| 3.4.2 | 431. Separate storage and performance sizing · 432. Provision only needed extras on gp3 |
| 3.4.3 | 437. Database Cost Commit Choices · 438. Calculate an Aurora pricing change · 441. Choose DynamoDB capacity mode |
| 3.4.4 | 445. Backup retention and copies · 446. Archive choice versus frequency |
| 3.4.5 | 450. Control telemetry cost upstream · 451. Retention and archive tiers |
| [Domain 4](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain4.html) | |
| 4.1.1 | 455. Find a migration wave boundary · 456. Map workloads before waves |
| 4.1.2 | 460. Rehearse a server rehost · 461. AWS MGN Production Cutover and Rollback |
| 4.1.3 | 480. Keep changes during database migration · 481. Cutover and Replication Planning for Database Migration · 486. DataSync file migration sequencing |
| 4.1.4 | 489. Replatform with minimal compatibility changes · 490. Lambda fit for bounded handlers |
| 4.1.5 | 494. Incremental Route Strangler · 495. Event-Driven Serverless with Retries |
| 4.1.6 | 498. Inventory-first modernization · 499. Behavioral parity validation |
| 4.2.1 | 504. Recovery Objective Choice · 505. Recovery Architecture Selection |
| 4.2.2 | 509. Rehearse replicated server recovery · 510. Continuous replication cutover and failback |
| 4.2.3 | 514. Executable recovery planning |
| 4.2.4 | 529. Switch the writer safely · 530. Regional Failover and Write Promotion |
| 4.2.5 | 533. Time recovery at the user boundary · 534. Measure Recovery and Verify Return Path |
| 4.2.6 | 537. Recover the whole container workload · 538. Active-active recovery inputs |
| 4.3.1 | 543. Centralize backup policy · 544. Separate recovery permissions |
| 4.3.2 | 547. Customer-visible failover timing |
| 4.3.3 | 551. Zone health and failover · 552. Queue retry protection |
| 4.3.4 | 557. S3 Object Lock retention choice · 558. Recovery-point lock and restore readiness |
| 4.3.5 | 562. Set a fault experiment’s boundary · 563. Interpret the fault experiment |
| [Domain 5](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03-domain5.html) | |
| 5.1.1 | 568. Synthesize and review changes |
| 5.1.2 | 574. Intercept a noncompliant deployment · 575. Lesson: Reconcile templates before deployment and after drift |
| 5.1.3 | 580. Keep credentials out of templates |
| 5.1.4 | 585. StackSet rollout controls |
| 5.2.1 | 589. Promote one tested revision |
| 5.2.2 | 593. Scan and Sign Release Gate |
| 5.2.3 | 597. Delegate least-privilege deployment |
| 5.2.4 | 602. Versioned AI evaluation baseline |
| 5.2.5 | 619. Traffic risk control choices |
| 5.3.1 | 625. Telemetry correlation basics |
| 5.3.2 | 629. Find the hidden container |
| 5.3.3 | 632. Cross-account log streaming to cheap archive |
| 5.3.4 | 636. Metric alarm handling |
| 5.3.5 | 639. Inference monitoring and agent behavior |
| 5.3.6 | 642. Scripted vs real-user monitoring |
| 5.3.7 | 646. SLO burn-rate alarm |
| 5.4.1 | 650. Plan peak and failover headroom |
| 5.4.2 | 653. Failure spread controls |
| 5.4.3 | 656. Demand-Signal Scaling Choices |
| 5.4.4 | 660. Match health signal to failure |
| 5.4.5 | 665. Incident Checklist Automation |

## In-scope services and features

The 105 entries follow the [AWS service list](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/sap-03-in-scope-services.html).

| Service or feature | Required decision |
| --- | --- |
| Amazon AppFlow | 174. Import SaaS data or react to events? |
| Amazon Athena | 19. Query files or manage a Spark job? |
| Amazon EMR | 19. Query files or manage a Spark job? |
| Amazon Kinesis Data Streams | 173. Which stream contract is fixed? |
| Amazon Managed Streaming for Apache Kafka (Amazon MSK) | 173. Which stream contract is fixed? |
| Amazon OpenSearch Service | 179. Search results or management dashboards? |
| Amazon QuickSight | 179. Search results or management dashboards? |
| Amazon Redshift | 200. Share a result or build a warehouse? |
| AWS Clean Rooms | 200. Share a result or build a warehouse? |
| AWS Glue | 169. Catalog or govern the lake? |
| AWS Lake Formation | 169. Catalog or govern the lake? |
| Amazon EventBridge | 174. Import SaaS data or react to events? |
| Amazon MQ | 122. Preserve a protocol or a workflow? |
| Amazon SNS | 10. Fan out, then buffer |
| Amazon SQS | 10. Fan out, then buffer |
| AWS Step Functions | 122. Preserve a protocol or a workflow? |
| AWS Budgets | 422. Forecast overspend or investigate it? |
| AWS Cost and Usage Report | 406. Allocate charges from billing records |
| AWS Cost Categories | 406. Allocate charges from billing records |
| AWS Cost Explorer | 422. Forecast overspend or investigate it? |
| Reserved Instances | 332. Buy the right commitment |
| Savings Plans | 332. Buy the right commitment |
| Amazon EC2 | 33. Who operates the host? |
| AWS Application Auto Scaling | 62. Store keyed state or scale throughput? |
| AWS Elastic Beanstalk | 491. Replatform a web application |
| AWS Fargate | 33. Who operates the host? |
| AWS Lambda | 491. Replatform a web application |
| AWS Local Zones | 132. Put compute close to the workload |
| AWS Outposts | 132. Put compute close to the workload |
| Amazon ECR | 594. Store an image or inspect its risk? |
| Amazon ECS | 34. Choose the container control plane |
| Amazon EKS | 34. Choose the container control plane |
| Amazon Aurora | 187. Select the relational engine |
| Amazon DocumentDB | 180. Document queries or wide-column access? |
| Amazon DynamoDB | 62. Store keyed state or scale throughput? |
| Amazon ElastiCache | 196. Disposable cache or primary memory database? |
| Amazon Keyspaces | 180. Document queries or wide-column access? |
| Amazon MemoryDB | 196. Disposable cache or primary memory database? |
| Amazon Neptune | 181. Follow relationships or measure time? |
| Amazon RDS | 187. Select the relational engine |
| Amazon Timestream | 181. Follow relationships or measure time? |
| AWS CDK | 569. Write constructs, then inspect resource changes |
| AWS CloudFormation | 569. Write constructs, then inspect resource changes |
| AWS CodeBuild | 590. Store source or run builds? |
| AWS CodeCommit | 590. Store source or run builds? |
| AWS CodeDeploy | 620. Coordinate stages or shift traffic? |
| AWS CodePipeline | 620. Coordinate stages or shift traffic? |
| AWS Distro for OpenTelemetry | 626. Instrument a request across services |
| AWS X-Ray | 626. Instrument a request across services |
| Amazon Bedrock | 90. Managed foundation model or custom endpoint? |
| Amazon SageMaker AI | 90. Managed foundation model or custom endpoint? |
| Amazon CloudWatch | 270. Diagnose an error or audit a change? |
| AWS CloudTrail | 270. Diagnose an error or audit a change? |
| AWS Compute Optimizer | 345. Rightsize or request more quota? |
| AWS Config | 576. Detect configuration drift and remediate it |
| AWS Control Tower | 265. Build a governed account fleet |
| AWS Organizations | 265. Build a governed account fleet |
| AWS Resilience Hub | 564. Assess a workload, then test a fault |
| AWS Resource Access Manager (AWS RAM) | 275. Share an existing network resource |
| Service Quotas | 345. Rightsize or request more quota? |
| AWS Systems Manager | 576. Detect configuration drift and remediate it |
| AWS Transform MGN (previously known as AWS Application Migration Service) | 462. Move servers or modernize a portfolio? |
| AWS Data Transfer Terminal | 117. Move a large dataset into AWS |
| AWS DMS | 482. Convert database objects or move rows? |
| AWS DataSync | 117. Move a large dataset into AWS |
| AWS SCT | 482. Convert database objects or move rows? |
| AWS Storage Gateway | 118. Mount a file share or accept SFTP? |
| AWS Transfer Family | 118. Mount a file share or accept SFTP? |
| AWS Transform | 462. Move servers or modernize a portfolio? |
| Amazon API Gateway | 38. Expose an API or connect internal services? |
| Amazon CloudFront | 163. Cache content or route new TCP connections? |
| Amazon Route 53 | 67. Resolve the name or distribute its connections? |
| Amazon VPC | 154. Place the network and its inspection points |
| Amazon VPC Lattice | 38. Expose an API or connect internal services? |
| AWS Cloud WAN | 141. Connect a whole network or expose one service? |
| AWS Direct Connect | 113. Dedicated path or encrypted tunnel? |
| AWS Global Accelerator | 163. Cache content or route new TCP connections? |
| AWS Network Firewall | 154. Place the network and its inspection points |
| AWS PrivateLink | 141. Connect a whole network or expose one service? |
| AWS Transit Gateway | 275. Share an existing network resource |
| AWS VPN | 113. Dedicated path or encrypted tunnel? |
| Elastic Load Balancing (ELB) | 67. Resolve the name or distribute its connections? |
| Amazon Cognito | 212. Authenticate a user, then authorize an action |
| Amazon GuardDuty | 271. Find a threat or centralize security data? |
| Amazon Inspector | 594. Store an image or inspect its risk? |
| Amazon Security Lake | 271. Find a threat or centralize security data? |
| Amazon Verified Permissions | 212. Authenticate a user, then authorize an action |
| AWS Certificate Manager (ACM) | 252. Obtain a certificate or administer an HSM? |
| AWS CloudHSM | 252. Obtain a certificate or administer an HSM? |
| AWS Directory Service | 206. Windows directory or AWS permission policy? |
| IAM | 206. Windows directory or AWS permission policy? |
| AWS KMS | 581. Protect a key or rotate a database password? |
| AWS Secrets Manager | 581. Protect a key or rotate a database password? |
| AWS Security Hub | 231. Verify a user’s device or aggregate findings? |
| AWS Shield | 155. Protect a public application at the right layer |
| AWS Verified Access | 231. Verify a user’s device or aggregate findings? |
| AWS WAF | 155. Protect a public application at the right layer |
| Amazon Data Lifecycle Manager | 447. Manage snapshot lifecycle or govern diverse backups? |
| Amazon EBS | 191. Mount the right storage interface |
| Amazon EFS | 191. Mount the right storage interface |
| Amazon FSx | 192. Keep Windows files or immutable objects? |
| Amazon S3 | 192. Keep Windows files or immutable objects? |
| AWS Backup | 447. Manage snapshot lifecycle or govern diverse backups? |
| AWS Elastic Disaster Recovery | 511. Recover replicated servers after an outage |
| AWS Fault Injection Service | 564. Assess a workload, then test a fault |
