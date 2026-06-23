#import "SharedSession.h"
#import <React/RCTLog.h>

// On iOS the "shared" scope is backed by an App Group container. Every app target that
// declares the same App Group (e.g. group.com.technoidentity.shared.container) automatically
// reads and writes the same NSUserDefaults suite, so no peer/IPC logic is needed here.
@implementation SharedSession
{
  NSString *_appGroupOverride;
}

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (NSDictionary *)constantsToExport
{
  NSString *bundleId = [[NSBundle mainBundle] bundleIdentifier] ?: @"";
  return @{ @"appId": bundleId };
}

// The `peerAppIds` argument is Android-only and ignored here. `appGroupId`, when provided,
// overrides the `SharedAppGroupID` value from Info.plist for the `shared` scope.
RCT_EXPORT_METHOD(configure:(NSArray *)peerAppIds
                  appGroupId:(NSString *)appGroupId
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  _appGroupOverride = appGroupId.length > 0 ? appGroupId : nil;
  resolve(@YES);
}

- (NSUserDefaults *)defaultsForScope:(NSString *)scope
{
  if ([scope isEqualToString:@"shared"]) {
    NSString *group = _appGroupOverride.length > 0
      ? _appGroupOverride
      : [[NSBundle mainBundle] objectForInfoDictionaryKey:@"SharedAppGroupID"];
    if (group.length > 0) {
      NSUserDefaults *defaults = [[NSUserDefaults alloc] initWithSuiteName:group];
      if (defaults != nil) {
        return defaults;
      }
      RCTLogWarn(@"[SharedSession] Could not open App Group '%@'. Check the App Groups capability. "
                  "Falling back to standard defaults.", group);
    } else {
      RCTLogWarn(@"[SharedSession] Missing 'SharedAppGroupID' in Info.plist. "
                  "Falling back to standard defaults.");
    }
  }
  return [NSUserDefaults standardUserDefaults];
}

RCT_EXPORT_METHOD(getItem:(NSString *)scope
                  key:(NSString *)key
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  NSString *value = [[self defaultsForScope:scope] stringForKey:key];
  resolve(value ?: (id)[NSNull null]);
}

RCT_EXPORT_METHOD(setItem:(NSString *)scope
                  key:(NSString *)key
                  value:(NSString *)value
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  NSUserDefaults *defaults = [self defaultsForScope:scope];
  [defaults setObject:value forKey:key];
  [defaults synchronize];
  resolve(@YES);
}

RCT_EXPORT_METHOD(removeItem:(NSString *)scope
                  key:(NSString *)key
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  NSUserDefaults *defaults = [self defaultsForScope:scope];
  [defaults removeObjectForKey:key];
  [defaults synchronize];
  resolve(@YES);
}

@end
