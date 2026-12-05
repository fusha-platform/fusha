import 'package:firebase_cluster/exports.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:force_update/data/firebase_version_source.dart';
import 'package:force_update/models/update_result.dart';
import 'package:force_update/version_checker.dart';

import 'package:mockito/annotations.dart';
import 'package:mockito/mockito.dart';
import 'package:needle/needle.dart';
import 'package:picasso/models/config.dart';

import 'force_update_test.mocks.dart';

@GenerateMocks([FireBaseVersionSource, FirebaseRemoteConfig])
void main() {
  final GetIt instance = GetIt.instance;

  late FireBaseVersionSource versionSource;
  late VersionChecker forceUpdate;
  late Config config;

  String currentVersion = '3.1.4';
  int buildNumber = 15;

  setUp(() async {
    TestWidgetsFlutterBinding.ensureInitialized();

    config = Config();

    if (!instance.isRegistered<Config>()) {
      instance.registerSingleton(
        config,
      );
    }

    versionSource = MockFireBaseVersionSource();
    forceUpdate = VersionChecker(
      versionSource,
    );
  });

  test('version source data test', () async {
    FireBaseVersionSource versionSource = FireBaseVersionSource(MockFirebaseRemoteConfig());

    bool shouldCheckVersion = true;
    String minVersion = '0.0.1';
    String maxVersion = '1.0.0';
    int minBuildNumber = 0;
    int maxBuildNumber = 1;

    when(versionSource.enableForceUpdate()).thenReturn(shouldCheckVersion);
    when(versionSource.minVersion()).thenReturn(minVersion);
    when(versionSource.maxVersion()).thenReturn(maxVersion);
    when(versionSource.minBuildNumber()).thenReturn(minBuildNumber);
    when(versionSource.maxBuildNumber()).thenReturn(maxBuildNumber);

    expect(versionSource.enableForceUpdate(), shouldCheckVersion);
    expect(versionSource.minVersion(), minVersion);
    expect(versionSource.maxVersion(), maxVersion);
    expect(versionSource.minBuildNumber(), minBuildNumber);
    expect(versionSource.maxBuildNumber(), maxBuildNumber);

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());
  });

  test('Should not update', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn('3.1.4');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(15);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update gently', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should update forcefully', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.1.5');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.forceUpdate);
  });

  test('Should not update (due to check being turned off)', () async {
    when(versionSource.enableForceUpdate()).thenReturn(false);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn('3.1.4');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(15);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should not update - gently (due to check being turned off)', () async {
    when(versionSource.enableForceUpdate()).thenReturn(false);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should not update - forcefully (due to check being turned off)', () async {
    when(versionSource.enableForceUpdate()).thenReturn(false);
    when(versionSource.minVersion()).thenReturn('3.1.5');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should not update - all data missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(null);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(null);
    when(versionSource.maxBuildNumber()).thenReturn(null);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should not update - enableForceUpdate missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(null);
    when(versionSource.minVersion()).thenReturn('3.1.5');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should not update - minVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.1.4');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(15);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update - minVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should update forcefully - minVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.forceUpdate);
  });

  test('Should not update - minVersion, minBuildNumber missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.1.4');
    when(versionSource.minBuildNumber()).thenReturn(null);
    when(versionSource.maxBuildNumber()).thenReturn(15);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update - minVersion, minBuildNumber missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(null);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should update forcefully - minVersion, minBuildNumber missing (invalid case)', () async {
    /// Not a valid case, we can't know if this should be a force update or not without
    /// any data about min version. Only if current version is older than remote then we
    /// Know we have an update but we can't force it.

    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(null);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should not update - maxVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(15);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update - maxVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(16);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should update forcefully - maxVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.1.5');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.forceUpdate);
  });

  test('Should not update - maxVersion, maxBuildNumber missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(null);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update - maxVersion, maxBuildNumber missing (invalid case)', () async {
    /// Not a valid case, we can't determine if the current
    /// version is the max or not.

    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.0.1');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(null);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });

  test('Should update forcefully - maxVersion, maxBuildNumber missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.1.6');
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(null);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.forceUpdate);
  });

  test('Should update - minVersion, maxVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.update);
  });

  test('Should update forcefully - minVersion, maxVersion missing', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn(null);
    when(versionSource.maxVersion()).thenReturn(null);
    when(versionSource.minBuildNumber()).thenReturn(16);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.forceUpdate);
  });

  test('Should not update - version discrepancy (minVersion = current, minBuildNumber < current)', () async {
    when(versionSource.enableForceUpdate()).thenReturn(true);
    when(versionSource.minVersion()).thenReturn('3.1.4');
    when(versionSource.maxVersion()).thenReturn('3.2.0');
    when(versionSource.minBuildNumber()).thenReturn(10);
    when(versionSource.maxBuildNumber()).thenReturn(20);

    UpdateResult shouldUpdate = await forceUpdate.checkShouldUpdate(
      currentVersion,
      buildNumber,
    );

    verify(versionSource.enableForceUpdate());
    verify(versionSource.minVersion());
    verify(versionSource.maxVersion());
    verify(versionSource.minBuildNumber());
    verify(versionSource.maxBuildNumber());

    expect(shouldUpdate, UpdateResult.noUpdate);
  });
}
